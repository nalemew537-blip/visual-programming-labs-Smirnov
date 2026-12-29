// Lab 8 — Smirnov, СДП УИР 241. Draft import definitions; not an export from a live Xano workspace.
workspace "lab8-smirnov-api" {
}
---
table smirnov_241_studios {
  schema {
    int id
    text name
    int capacity
    bool available
    text location
  }
  index = [{type: "primary", field: [{name: "id"}]}]
}
---
table smirnov_241_equipment {
  schema {
    int id
    text name
    enum category {
      values = ["camera", "audio", "support", "light"]
    }
    decimal hourly_rate
    bool available
  }
  index = [{type: "primary", field: [{name: "id"}]}]
}
---
table smirnov_241_bookings {
  schema {
    int id
    text title
    int studio_id {
      table = "smirnov_241_studios"
    }
    int equipment_id {
      table = "smirnov_241_equipment"
    }
    timestamp start_at
    int duration_hours
    enum status {
      values = ["planned", "confirmed", "completed"]
    }
    bool paid
  }
  index = [{type: "primary", field: [{name: "id"}]}]
}
---
api_group "Smirnov / СДП УИР 241" {
  description = "Lab 8 — учебное бронирование медиастудии. Только вымышленные данные."
  canonical = "lab8-smirnov"
}
---
query smirnov_241_bookings verb=GET {
  api_group = "Smirnov / СДП УИР 241"
  description = "Список броней; необязательный query-параметр status"
  input {
    enum status? {
      values = ["planned", "confirmed", "completed"]
    }
  }
  stack {
    db.query smirnov_241_bookings {
      where = $db.smirnov_241_bookings.status ==? $input.status
      sort = {id: "asc"}
      return = {type: "list"}
    } as $bookings
  }
  response = {status: "ok", data: $bookings}
}
---
query "smirnov_241_bookings/{id}" verb=GET {
  api_group = "Smirnov / СДП УИР 241"
  input {
    int id
  }
  stack {
    db.get smirnov_241_bookings {
      field_name = "id"
      field_value = $input.id
    } as $booking
    precondition ($booking != null) {
      error_type = "notfound"
      error = "Booking not found"
    }
  }
  response = {status: "ok", data: $booking}
}
---
query smirnov_241_bookings verb=POST {
  api_group = "Smirnov / СДП УИР 241"
  input {
    text title filters=trim
    int studio_id
    int equipment_id
    timestamp start_at
    int duration_hours
    enum status {
      values = ["planned", "confirmed", "completed"]
    }
    bool paid
  }
  stack {
    precondition ($input.title != "") {
      error_type = "badrequest"
      error = "Title is required"
    }
    precondition ($input.duration_hours > 0) {
      error_type = "badrequest"
      error = "Duration must be positive"
    }
    db.get smirnov_241_studios {
      field_name = "id"
      field_value = $input.studio_id
    } as $studio
    precondition ($studio != null) {
      error_type = "badrequest"
      error = "Unknown studio_id"
    }
    db.get smirnov_241_equipment {
      field_name = "id"
      field_value = $input.equipment_id
    } as $equipment
    precondition ($equipment != null) {
      error_type = "badrequest"
      error = "Unknown equipment_id"
    }
    db.add smirnov_241_bookings {
      data = {
        title: $input.title
        studio_id: $input.studio_id
        equipment_id: $input.equipment_id
        start_at: $input.start_at
        duration_hours: $input.duration_hours
        status: $input.status
        paid: $input.paid
      }
    } as $created
  }
  response = {status: "ok", data: $created}
}
---
query "smirnov_241_bookings/{id}" verb=PATCH {
  api_group = "Smirnov / СДП УИР 241"
  input {
    int id
    text? title? filters=trim
    int? studio_id?
    int? equipment_id?
    timestamp? start_at?
    int? duration_hours?
    enum? status? {
      values = ["planned", "confirmed", "completed"]
    }
    bool? paid?
  }
  stack {
    db.get smirnov_241_bookings {
      field_name = "id"
      field_value = $input.id
    } as $booking
    precondition ($booking != null) {
      error_type = "notfound"
      error = "Booking not found"
    }
    var $changes {
      value = {}
    }
    conditional {
      if ($input.title != null) {
        precondition ($input.title != "") {
          error_type = "badrequest"
          error = "Title is required"
        }
      }
    }
    conditional {
      if ($input.duration_hours != null) {
        precondition ($input.duration_hours > 0) {
          error_type = "badrequest"
          error = "Duration must be positive"
        }
      }
    }
    conditional {
      if ($input.studio_id != null) {
        db.get smirnov_241_studios {
          field_name = "id"
          field_value = $input.studio_id
        } as $studio
        precondition ($studio != null) {
          error_type = "badrequest"
          error = "Unknown studio_id"
        }
      }
    }
    conditional {
      if ($input.equipment_id != null) {
        db.get smirnov_241_equipment {
          field_name = "id"
          field_value = $input.equipment_id
        } as $equipment
        precondition ($equipment != null) {
          error_type = "badrequest"
          error = "Unknown equipment_id"
        }
      }
    }
    conditional {
      if ($input.title != null) {
        var.update $changes {
          value = $changes|set:"title":$input.title
        }
      }
    }
    conditional {
      if ($input.studio_id != null) {
        var.update $changes {
          value = $changes|set:"studio_id":$input.studio_id
        }
      }
    }
    conditional {
      if ($input.equipment_id != null) {
        var.update $changes {
          value = $changes|set:"equipment_id":$input.equipment_id
        }
      }
    }
    conditional {
      if ($input.start_at != null) {
        var.update $changes {
          value = $changes|set:"start_at":$input.start_at
        }
      }
    }
    conditional {
      if ($input.duration_hours != null) {
        var.update $changes {
          value = $changes|set:"duration_hours":$input.duration_hours
        }
      }
    }
    conditional {
      if ($input.status != null) {
        var.update $changes {
          value = $changes|set:"status":$input.status
        }
      }
    }
    conditional {
      if ($input.paid != null) {
        var.update $changes {
          value = $changes|set:"paid":$input.paid
        }
      }
    }
    db.patch smirnov_241_bookings {
      field_name = "id"
      field_value = $input.id
      data = $changes
    } as $updated
  }
  response = {status: "ok", data: $updated}
}
---
query "smirnov_241_bookings/{id}" verb=DELETE {
  api_group = "Smirnov / СДП УИР 241"
  input {
    int id
  }
  stack {
    db.get smirnov_241_bookings {
      field_name = "id"
      field_value = $input.id
    } as $booking
    precondition ($booking != null) {
      error_type = "notfound"
      error = "Booking not found"
    }
    db.del smirnov_241_bookings {
      field_name = "id"
      field_value = $input.id
    }
  }
  response = {status: "ok", data: {id: $input.id, deleted: true}}
}
