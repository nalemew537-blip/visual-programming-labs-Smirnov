from pathlib import Path
from zipfile import ZipFile, BadZipFile
from xml.etree import ElementTree as ET
import json

ROOT = Path(__file__).resolve().parent
RESULTS = []

def run(name, fn):
    try:
        fn()
        RESULTS.append({"name": name, "status": "passed"})
    except Exception as exc:
        RESULTS.append({"name": name, "status": "failed", "error": str(exc)})

def require(condition, message):
    if not condition:
        raise AssertionError(message)

archive_path = ROOT / "exports" / "lab6-smirnov.aia"
source_dir = ROOT / "source"

def check_archive():
    require(archive_path.exists(), "AIA archive is missing")
    with ZipFile(archive_path) as zf:
        bad = zf.testzip()
        require(bad is None, "ZIP CRC check failed at " + str(bad))
        names = zf.namelist()
        def find_suffix(suffix):
            matches = [name for name in names if name.endswith(suffix)]
            require(len(matches) == 1, "Expected exactly one " + suffix + ", found: " + repr(matches))
            return matches[0]
        props_name = find_suffix("project.properties")
        scm_name = find_suffix("Screen1.scm")
        bky_name = find_suffix("Screen1.bky")
        props = zf.read(props_name)
        scm = zf.read(scm_name)
        bky = zf.read(bky_name)
        require(props == (source_dir / "project.properties").read_bytes(), "project.properties differs from source")
        require(scm == (source_dir / "Screen1.scm").read_bytes(), "Screen1.scm differs from source")
        require(bky == (source_dir / "Screen1.bky").read_bytes(), "Screen1.bky differs from source")
        return props.decode("utf-8"), scm.decode("utf-8"), bky.decode("utf-8"), names

archive_data = {}
def test_zip():
    props, scm, bky, names = check_archive()
    archive_data.update({"props": props, "scm": scm, "bky": bky, "names": names})
run("AIA archive opens and passes ZIP CRC check", test_zip)

def test_project_properties():
    require(bool(archive_data), "archive not loaded")
    props = dict(line.split("=", 1) for line in archive_data["props"].splitlines() if "=" in line)
    require(props.get("name") == "lab6_smirnov_hello", "unexpected project name")
    require(props.get("main", "").endswith(".Screen1"), "main Screen1 class is missing")
    require(props.get("versionname") == "1.0", "unexpected version name")
run("project.properties has the expected Kodular project metadata", test_project_properties)

def test_screen_scm():
    scm = archive_data["scm"]
    require("#|" in scm and "$JSON" in scm and "|#" in scm, "Screen1.scm JSON wrapper is missing")
    raw = scm.split("#|$JSON", 1)[1].split("|#", 1)[0].strip()
    data = json.loads(raw)
    props = data["Properties"]
    components = props.get("$Components", [])
    names = {item.get("$Name"): item for item in components}
    require(props.get("$Name") == "Screen1", "Screen1 form not found")
    require(names.get("SmirnovTitle", {}).get("$Type") == "Label", "title Label missing")
    require(names.get("SmirnovName", {}).get("$Type") == "TextBox", "name TextBox missing")
    require(names.get("SmirnovHello", {}).get("$Type") == "Button", "greeting Button missing")
    require(names.get("SmirnovResult", {}).get("$Type") == "Label", "result Label missing")
    require(names.get("SmirnovGroup", {}).get("$Type") == "Label", "student Label missing")
    require(names["SmirnovHello"].get("Text") == "Поздороваться", "button caption mismatch")
    require(names["SmirnovName"].get("Hint") == "Ваше имя", "TextBox hint mismatch")
run("Screen1.scm JSON and five UI components are valid", test_screen_scm)

def test_blocks():
    root = ET.fromstring(archive_data["bky"])
    blocks = [node for node in root.iter() if node.tag.rsplit("}", 1)[-1] == "block"]
    types = {block.attrib.get("type") for block in blocks}
    require("component_event" in types, "Button Click event block missing")
    require("controls_if" in types, "if/else block missing")
    require("text_isempty" in types, "empty-name condition missing")
    require("text_join" in types, "greeting join block missing")
    require("component_set_get" in types, "component text get/set blocks missing")
    texts = {node.text or "" for node in root.iter() if node.tag.rsplit("}", 1)[-1] == "field" and node.attrib.get("name") == "TEXT"}
    require("Введите имя!" in texts, "empty-name message missing")
    require("Привет, " in texts and "!" in texts, "greeting text fragments missing")
    event = next(block for block in blocks if block.attrib.get("type") == "component_event")
    mutation = next((node for node in event if node.tag.rsplit("}", 1)[-1] == "mutation"), None)
    require(mutation is not None and mutation.attrib.get("instance_name") == "SmirnovHello", "Click event is not attached to greeting button")
    require(mutation.attrib.get("event_name") == "Click", "button Click event is missing")
run("Screen1.bky XML contains the required greeting and if/else logic", test_blocks)

summary = {
    "lab": "6 — Kodular",
    "scope": "AIA ZIP structure, embedded source files, component metadata and Blockly XML; no Kodular Creator import or device runtime",
    "passed": sum(1 for item in RESULTS if item["status"] == "passed"),
    "failed": sum(1 for item in RESULTS if item["status"] == "failed"),
    "results": RESULTS,
}
evidence = ROOT / "evidence"
evidence.mkdir(exist_ok=True)
(evidence / "aia-validation.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(json.dumps(summary, ensure_ascii=False, indent=2))
if summary["failed"]:
    raise SystemExit(1)
