from pathlib import Path
from zipfile import ZipFile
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

def local_name(tag):
    return tag.rsplit("}", 1)[-1]

def direct_child(parent, name, attr_name=None, attr_value=None):
    for child in list(parent):
        if local_name(child.tag) != name:
            continue
        if attr_name is not None and child.attrib.get(attr_name) != attr_value:
            continue
        return child
    return None

def block_in(parent, input_name, input_tag):
    container = direct_child(parent, input_tag, "name", input_name)
    if container is None:
        return None
    return direct_child(container, "block")

archive_path = ROOT / "exports" / "lab6-smirnov.aia"
source_dir = ROOT / "source"
archive_data = {}

def load_archive():
    require(archive_path.exists(), "AIA archive is missing")
    with ZipFile(archive_path) as zf:
        bad = zf.testzip()
        require(bad is None, "ZIP CRC check failed at " + str(bad))
        names = zf.namelist()
        def find_suffix(suffix):
            matches = [name for name in names if name.endswith(suffix)]
            require(len(matches) == 1, "Expected exactly one " + suffix + ", found: " + repr(matches))
            return matches[0]
        props = zf.read(find_suffix("project.properties"))
        scm = zf.read(find_suffix("Screen1.scm"))
        bky = zf.read(find_suffix("Screen1.bky"))
        require(props == (source_dir / "project.properties").read_bytes(), "project.properties differs from source")
        require(scm == (source_dir / "Screen1.scm").read_bytes(), "Screen1.scm differs from source")
        require(bky == (source_dir / "Screen1.bky").read_bytes(), "Screen1.bky differs from source")
        return {
            "props": props.decode("utf-8"),
            "scm": scm.decode("utf-8"),
            "bky": bky.decode("utf-8"),
            "names": names,
        }

def test_archive():
    archive_data.update(load_archive())
run("AIA archive opens, passes ZIP CRC and matches the source files", test_archive)

def test_project_properties():
    require(bool(archive_data), "archive not loaded")
    props = dict(line.split("=", 1) for line in archive_data["props"].splitlines() if "=" in line)
    require(props.get("name") == "lab6_Smirnov241_Hello", "unexpected project name")
    require(props.get("main") == "io.kodular.nalemew537.lab6_Smirnov241_Hello.Screen1", "unexpected main Screen1 class")
    require(props.get("versionname") == "1.0", "unexpected version name")
    require(json.loads(archive_data["scm"].split("$JSON", 1)[1].split("|#", 1)[0])["Properties"]["AppName"] == props["name"], "unexpected app name")
    require(props.get("sizing") == "Responsive", "responsive sizing is not enabled")
run("Kodular project metadata is consistent", test_project_properties)

scm_data = {}
def test_screen_scm():
    scm = archive_data["scm"]
    require("#|" in scm and "$JSON" in scm and "|#" in scm, "Screen1.scm JSON wrapper is missing")
    raw = scm.split("$JSON", 1)[1].split("|#", 1)[0].strip()
    data = json.loads(raw)
    props = data["Properties"]
    components = props.get("$Components", [])
    names = {item.get("$Name"): item for item in components}
    require(props.get("$Name") == "Screen1", "Screen1 form not found")
    require(props.get("Title") == "Приветствие", "screen title mismatch")
    expected = {
        "Smirnov241Title": "Label",
        "Smirnov241Name": "TextBox",
        "Smirnov241Hello": "Button",
        "Smirnov241Result": "Label",
        "Smirnov241Group": "Label",
    }
    require(len(components) == len(expected), "unexpected number of screen components")
    for name, component_type in expected.items():
        require(names.get(name, {}).get("$Type") == component_type, name + " component missing or has wrong type")
    require(names["Smirnov241Hello"].get("Text") == "Поздороваться", "button caption mismatch")
    require(names["Smirnov241Name"].get("Hint") == "Ваше имя", "TextBox hint mismatch")
    require(names["Smirnov241Group"].get("Text") == "Smirnov / СДП УИР 241", "student/group label mismatch")
    uuids = [item.get("Uuid") for item in components]
    require(len(set(uuids)) == len(uuids) and all(uuids), "component UUIDs must be unique and non-empty")
    scm_data.update({"components": names, "form": props})
run("Screen1.scm JSON, properties and five UI components are valid", test_screen_scm)

block_data = {}
def test_block_xml():
    root = ET.fromstring(archive_data["bky"])
    blocks = [node for node in root.iter() if local_name(node.tag) == "block"]
    require(len(blocks) >= 10, "too few Blockly blocks")
    ids = [block.attrib.get("id") for block in blocks]
    require(all(ids) and len(set(ids)) == len(ids), "Blockly block IDs must be unique and non-empty")
    event = next((block for block in blocks if block.attrib.get("type") == "component_event"), None)
    require(event is not None, "Button Click event block missing")
    mutation = direct_child(event, "mutation")
    require(mutation is not None, "event mutation missing")
    require(mutation.attrib.get("instance_name") == "Smirnov241Hello", "Click event is not attached to greeting button")
    require(mutation.attrib.get("event_name") == "Click", "button Click event is missing")
    logic = block_in(event, "DO", "statement")
    require(logic is not None and logic.attrib.get("type") == "controls_if", "event must execute an if/else block")
    if_mutation = direct_child(logic, "mutation")
    require(if_mutation is not None and if_mutation.attrib.get("else") == "1", "if/else block must contain ELSE branch")
    empty_check = block_in(logic, "IF0", "value")
    require(empty_check is not None and empty_check.attrib.get("type") == "text_isEmpty", "IF0 must check whether the name is empty")
    name_getter = block_in(empty_check, "VALUE", "value")
    require(name_getter is not None and name_getter.attrib.get("type") == "component_set_get", "empty check must read the name TextBox")
    name_mutation = direct_child(name_getter, "mutation")
    require(name_mutation is not None and name_mutation.attrib.get("instance_name") == "Smirnov241Name", "empty check reads the wrong component")
    require(name_mutation.attrib.get("set_or_get") == "get" and name_mutation.attrib.get("property_name") == "Text", "empty check must read TextBox.Text")

    empty_setter = block_in(logic, "DO0", "statement")
    require(empty_setter is not None and empty_setter.attrib.get("type") == "component_set_get", "empty branch must set result label")
    empty_mutation = direct_child(empty_setter, "mutation")
    require(empty_mutation is not None and empty_mutation.attrib.get("instance_name") == "Smirnov241Result", "empty branch sets wrong component")
    empty_text = block_in(empty_setter, "VALUE", "value")
    require(empty_text is not None and empty_text.attrib.get("type") == "text", "empty branch message block missing")
    empty_field = direct_child(empty_text, "field", "name", "TEXT")
    require(empty_field is not None and empty_field.text == "Введите имя!", "empty-name message text mismatch")

    greeting_setter = block_in(logic, "ELSE", "statement")
    require(greeting_setter is not None and greeting_setter.attrib.get("type") == "component_set_get", "ELSE branch must set result label")
    greeting_mutation = direct_child(greeting_setter, "mutation")
    require(greeting_mutation is not None and greeting_mutation.attrib.get("instance_name") == "Smirnov241Result", "greeting branch sets wrong component")
    join = block_in(greeting_setter, "VALUE", "value")
    require(join is not None and join.attrib.get("type") == "text_join", "greeting must concatenate text")
    join_mutation = direct_child(join, "mutation")
    require(join_mutation is not None and join_mutation.attrib.get("items") == "3", "greeting join must have three parts")
    prefix = block_in(join, "ADD0", "value")
    name_value = block_in(join, "ADD1", "value")
    suffix = block_in(join, "ADD2", "value")
    require(prefix is not None and prefix.attrib.get("type") == "text", "greeting prefix block missing")
    require(name_value is not None and name_value.attrib.get("type") == "component_set_get", "greeting name getter missing")
    require(suffix is not None and suffix.attrib.get("type") == "text", "greeting suffix block missing")
    prefix_field = direct_child(prefix, "field", "name", "TEXT")
    suffix_field = direct_child(suffix, "field", "name", "TEXT")
    require(prefix_field is not None and prefix_field.text == "Привет, ", "greeting prefix mismatch")
    require(suffix_field is not None and suffix_field.text == "!", "greeting suffix mismatch")
    name_value_mutation = direct_child(name_value, "mutation")
    require(name_value_mutation is not None and name_value_mutation.attrib.get("instance_name") == "Smirnov241Name", "greeting reads the wrong TextBox")
    require(name_value_mutation.attrib.get("set_or_get") == "get" and name_value_mutation.attrib.get("property_name") == "Text", "greeting must use TextBox.Text")

    component_names = set(scm_data["components"])
    for block in blocks:
        if block.attrib.get("type") == "component_set_get":
            block_mutation = direct_child(block, "mutation")
            require(block_mutation is not None, "component block mutation missing")
            component_name = block_mutation.attrib.get("instance_name")
            require(component_name in component_names, "block references unknown component " + str(component_name))
            selector = direct_child(block, "field", "name", "COMPONENT_SELECTOR")
            require(selector is not None and selector.text == component_name, "component selector and mutation disagree")
    block_data.update({"block_count": len(blocks), "event": event, "logic": logic})
run("Blockly XML connections implement the required greeting and empty-name logic", test_block_xml)

def evaluate_expression(block, name_value):
    block_type = block.attrib.get("type")
    if block_type == "text":
        field = direct_child(block, "field", "name", "TEXT")
        require(field is not None, "text block has no TEXT field")
        return field.text or ""
    if block_type == "component_set_get":
        mutation = direct_child(block, "mutation")
        require(mutation is not None, "component getter mutation missing")
        require(mutation.attrib.get("set_or_get") == "get", "expected a getter block")
        require(mutation.attrib.get("instance_name") == "Smirnov241Name", "unexpected component getter")
        require(mutation.attrib.get("property_name") == "Text", "expected Text property")
        return name_value
    if block_type == "text_join":
        mutation = direct_child(block, "mutation")
        require(mutation is not None, "text_join mutation missing")
        count = int(mutation.attrib.get("items", "0"))
        return "".join(
            evaluate_expression(block_in(block, "ADD" + str(index), "value"), name_value)
            for index in range(count)
        )
    raise AssertionError("Unsupported expression block in greeting: " + str(block_type))

def evaluate_greeting(name_value):
    logic = block_data["logic"]
    condition = block_in(logic, "IF0", "value")
    require(condition is not None and condition.attrib.get("type") == "text_isEmpty", "empty-name condition missing")
    name_getter = block_in(condition, "VALUE", "value")
    actual_name = evaluate_expression(name_getter, name_value)
    branch_name = "DO0" if actual_name == "" else "ELSE"
    setter = block_in(logic, branch_name, "statement")
    require(setter is not None, "selected greeting branch is missing")
    return evaluate_expression(block_in(setter, "VALUE", "value"), name_value)

def test_greeting_examples():
    require(evaluate_greeting("") == "Введите имя!", "empty-name path must show the validation message")
    require(evaluate_greeting("Арсений") == "Привет, Арсений!", "non-empty path must build the greeting")
run("Execute empty-name and non-empty-name cases from the actual Blockly graph", test_greeting_examples)

creator_archive_path = ROOT / "exports" / "lab6-smirnov-creator.aia"
def test_creator_archive():
    require(creator_archive_path.exists(), "Kodular Creator export is missing")
    with ZipFile(creator_archive_path) as zf:
        bad = zf.testzip()
        require(bad is None, "Creator export ZIP CRC check failed at " + str(bad))
        names = zf.namelist()
        def find_creator_suffix(suffix):
            matches = [name for name in names if name.endswith(suffix)]
            require(len(matches) == 1, "Creator export expected exactly one " + suffix + ", found: " + repr(matches))
            return matches[0]
        props_text = zf.read(find_creator_suffix("project.properties")).decode("utf-8")
        scm_text = zf.read(find_creator_suffix("Screen1.scm")).decode("utf-8")
        bky_text = zf.read(find_creator_suffix("Screen1.bky")).decode("utf-8")
        props = dict(line.split("=", 1) for line in props_text.splitlines() if "=" in line)
        require(props.get("name") == "lab6_smirnov", "Creator export project name mismatch")
        require(props.get("main") == "io.kodular.nalemew537.lab6_smirnov.Screen1", "Creator export main Screen1 class mismatch")
        require(props.get("aname") == "Smirnov Hello", "Creator export app name mismatch")
        raw = scm_text.split("$JSON", 1)[1].split("|#", 1)[0].strip()
        scm = json.loads(raw)
        form = scm["Properties"]
        components = form.get("$Components", [])
        names_by_component = {item.get("$Name"): item for item in components}
        require(form.get("$Name") == "Screen1", "Creator export Screen1 form missing")
        require(form.get("Title") == "Приветствие", "Creator export screen title mismatch")
        expected = {"SmirnovTitle": "Label", "SmirnovName": "TextBox", "SmirnovHello": "Button", "SmirnovResult": "Label", "SmirnovGroup": "Label"}
        require(len(components) == 5, "Creator export must contain five UI components")
        for component_name, component_type in expected.items():
            require(names_by_component.get(component_name, {}).get("$Type") == component_type, component_name + " missing from Creator export")
        require(names_by_component["SmirnovName"].get("Hint") == "Ваше имя", "Creator export TextBox hint mismatch")
        require(names_by_component["SmirnovGroup"].get("Text") == "Smirnov / СДП УИР 241", "Creator export surname/group label mismatch")
        root = ET.fromstring(bky_text)
        blocks = [node for node in root.iter() if local_name(node.tag) == "block"]
        require(len(blocks) == 11, "Creator export must contain exactly 11 Blockly blocks, found " + str(len(blocks)))
        block_ids = [block.attrib.get("id") for block in blocks]
        require(all(block_ids) and len(set(block_ids)) == len(block_ids), "Creator export Blockly IDs must be unique")
        event = next((block for block in blocks if block.attrib.get("type") == "component_event"), None)
        require(event is not None, "Creator export Button Click event missing")
        event_mutation = direct_child(event, "mutation")
        require(event_mutation is not None and event_mutation.attrib.get("instance_name") == "SmirnovHello" and event_mutation.attrib.get("event_name") == "Click", "Creator export Click event is attached incorrectly")
        logic = block_in(event, "DO", "statement")
        require(logic is not None and logic.attrib.get("type") == "controls_if", "Creator export Click event must connect to if/else")
        if_mutation = direct_child(logic, "mutation")
        require(if_mutation is not None and if_mutation.attrib.get("else") == "1", "Creator export if block must contain ELSE")
        empty_check = block_in(logic, "IF0", "value")
        require(empty_check is not None and empty_check.attrib.get("type") == "text_isempty", "Creator export must test empty TextBox.Text")
        empty_branch = block_in(logic, "DO0", "statement")
        greeting_branch = block_in(logic, "ELSE", "statement")
        require(empty_branch is not None and greeting_branch is not None, "Creator export must connect both if/else branches")
        empty_message = block_in(empty_branch, "VALUE", "value")
        require(empty_message is not None and empty_message.attrib.get("type") == "text", "Creator export empty-name message is missing")
        empty_field = direct_child(empty_message, "field", "name", "TEXT")
        require(empty_field is not None and empty_field.text == "Введите имя!", "Creator export empty-name message mismatch")
        join = block_in(greeting_branch, "VALUE", "value")
        require(join is not None and join.attrib.get("type") == "text_join", "Creator export greeting must use text_join")
        join_mutation = direct_child(join, "mutation")
        require(join_mutation is not None and join_mutation.attrib.get("items") == "3", "Creator export greeting join must have three parts")
        require(direct_child(root, "yacodeblocks") is not None, "Creator export yacodeblocks metadata missing")
run("Kodular Creator export passes CRC and contains the five-component, 11-block greeting app", test_creator_archive)

summary = {
    "lab": "6 — Kodular",
    "scope": "AIA archive structure, component metadata and exact Blockly connection graph; no Kodular Creator import or device runtime",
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
