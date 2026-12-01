/*
  Name: Jordan Gevedon
  File Name: script.js
  Date: 11/30/2026
*/

$(function () {

  // >>Shared saving and loading (character.html and notes.html)
  function saveData(key, data, label) {
    try {
      localStorage.setItem(key, JSON.stringify(data));
      $("#save-status").text(label + " saved at " + new Date().toLocaleTimeString() + ".");
      return true;
    } catch (error) {
      $("#save-status").text("Saving is not available in this browser.");
      return false;
    }
  }

  function loadData(key) {
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch (error) {
      return null;
    }
  }

  function clearData(key) {
    try {
      localStorage.removeItem(key);
    } catch (error) {
      // Nothing to clear if saving is not available
    }
  }

  // >> Dice roller (index.html)
  $(document).off("click.dice").on("click.dice", ".dice", function () {
    var sides = Number($(this).data("sides"));
    var roll = Math.floor(Math.random() * sides) + 1;
    var message = "You rolled a " + roll + " on a d" + sides + "!";

    if (sides === 20 && roll === 20) {
      message += " Critical hit!";
    } else if (sides === 20 && roll === 1) {
      message += " Critical fail...";
    }

    $("#result").text(message);
  });

  // >> Ability scores (character.html)
  function clampScore(value) {
    var n = parseInt(value, 10);
    if (isNaN(n)) {
      n = 10;
    }
    return Math.max(1, Math.min(30, n));
  }

  function formatMod(score) {
    var mod = Math.floor((score - 10) / 2);
    return mod >= 0 ? "+" + mod : String(mod);
  }

  function updateRow($row) {
    var score = clampScore($row.find(".score").val());
    $row.find(".score").val(score);
    $row.find(".mod").text(formatMod(score));
  }

  // Typing a score to update modifier
  $(document).off("input.score change.score").on("input.score change.score", ".score", function () {
    updateRow($(this).closest("tr"));
  });

  // Plus and minus buttons to raise or lower a score by one
  $(document).off("click.step").on("click.step", ".step", function () {
    var $row = $(this).closest("tr");
    var change = $(this).hasClass("plus") ? 1 : -1;
    var score = clampScore($row.find(".score").val()) + change;
    $row.find(".score").val(clampScore(score));
    updateRow($row);
  });

  // Rolling four dice for each ability and drop the lowest
  $(document).off("click.roll").on("click.roll", "#roll-stats", function () {
    $("#ability-table tbody tr").each(function () {
      var dice = [];
      for (var i = 0; i < 4; i++) {
        dice.push(Math.floor(Math.random() * 6) + 1);
      }
      dice.sort(function (a, b) { return a - b; });
      $(this).find(".score").val(dice[1] + dice[2] + dice[3]);
      updateRow($(this));
    });
  });

  // >> Inventory (character.html)
  function updateWeight() {
    var total = 0;
    $("#inventory-body tr").each(function () {
      var qty = parseFloat($(this).find(".item-qty").val()) || 0;
      var weight = parseFloat($(this).find(".item-weight").val()) || 0;
      total += qty * weight;
    });
    $("#total-weight").text("Total weight: " + total.toFixed(1) + " lb");
  }

  function newItemRow() {
    return '<tr>' +
      '<td><input type="text" class="item-name" placeholder="Item name" aria-label="Item name"></td>' +
      '<td><input type="number" class="item-qty" min="0" value="1" aria-label="Quantity"></td>' +
      '<td><input type="number" class="item-weight" min="0" step="0.1" value="0" aria-label="Weight in pounds"></td>' +
      '<td><button class="remove-btn" aria-label="Remove item">&#10005;</button></td>' +
      '</tr>';
  }

  $(document).off("click.add").on("click.add", "#add-item", function () {
    $("#inventory-body").append(newItemRow());
    updateWeight();
  });

  $(document).off("click.remove").on("click.remove", ".remove-btn", function () {
    $(this).closest("tr").remove();
    updateWeight();
  });

  $(document).off("input.weight").on("input.weight", ".item-qty, .item-weight", updateWeight);

  // Saving the sheet (character.html)
  var detailIds = ["sheet-name", "sheet-race", "sheet-class", "sheet-level"];

  function saveSheet() {
    var data = { details: {}, scores: [], items: [] };

    detailIds.forEach(function (id) {
      data.details[id] = $("#" + id).val();
    });

    $("#ability-table .score").each(function () {
      data.scores.push($(this).val());
    });

    $("#inventory-body tr").each(function () {
      data.items.push({
        name: $(this).find(".item-name").val(),
        qty: $(this).find(".item-qty").val(),
        weight: $(this).find(".item-weight").val()
      });
    });

    saveData("tavernSheet", data, "Sheet");
  }

  function loadSheet() {
    var data = loadData("tavernSheet");
    if (!data) {
      return;
    }

    detailIds.forEach(function (id) {
      if (data.details && data.details[id] !== undefined) {
        $("#" + id).val(data.details[id]);
      }
    });

    $("#ability-table .score").each(function (i) {
      if (data.scores && data.scores[i] !== undefined) {
        $(this).val(data.scores[i]);
      }
    });

    if (data.items && data.items.length > 0) {
      $("#inventory-body").empty();
      data.items.forEach(function (item) {
        var $row = $(newItemRow());
        $row.find(".item-name").val(item.name);
        $row.find(".item-qty").val(item.qty);
        $row.find(".item-weight").val(item.weight);
        $("#inventory-body").append($row);
      });
    }
  }

  // Saving a moment after any change so the new values are included
  function queueSave() {
    setTimeout(saveSheet, 0);
  }

  $(document).off("input.save change.save click.save").on("input.save change.save click.save", "#character-sheet input, #character-sheet button:not(#reset-sheet)", queueSave);

  // Reset the sheet back to blank after asking first
  $(document).off("click.resetsheet").on("click.resetsheet", "#reset-sheet", function () {
    if (window.confirm("Reset the whole sheet? This cannot be undone.")) {
      clearData("tavernSheet");
      window.location.reload();
    }
  });

  // Loading the saved sheet and set the starting numbers when the page loads
  if ($("#character-sheet").length) {
    loadSheet();
  }
  $("#ability-table tbody tr").each(function () {
    updateRow($(this));
  });
  updateWeight();

  // >> Initiative tracker (index.html)
  var turn = 0;

  function highlightTurn() {
    var $items = $("#initiative-list li");
    $items.removeClass("current");
    if ($items.length === 0) {
      $("#turn-message").text("No combatants yet. Add someone to begin.");
      return;
    }
    var $current = $items.eq(turn % $items.length).addClass("current");
    $("#turn-message").text("It is " + $current.find(".init-name").text() + "'s turn.");
  }

  function sortInitiative() {
    var items = $("#initiative-list li").get();
    items.sort(function (a, b) {
      return Number($(b).attr("data-init")) - Number($(a).attr("data-init"));
    });
    $("#initiative-list").append(items);
    turn = 0;
    highlightTurn();
  }

  function rollD20() {
    return Math.floor(Math.random() * 20) + 1;
  }

  // Adding a combatant and rolling a d20 if no initiative was typed
  $(document).off("click.addcombatant").on("click.addcombatant", "#add-combatant", function () {
    var name = $.trim($("#init-name").val());
    var value = parseInt($("#init-value").val(), 10);
    if (name === "") {
      return;
    }
    if (isNaN(value)) {
      value = rollD20();
    }
    var $li = $("<li></li>").attr("data-init", value);
    $li.append($('<span class="init-name"></span>').text(name));
    $li.append(" ");
    $li.append($('<span class="init-score"></span>').text(value));
    $li.append(" ");
    $li.append('<button class="remove-init" aria-label="Remove combatant">&#10005;</button>');
    $("#initiative-list").append($li);
    $("#init-name").val("");
    $("#init-value").val("");
    sortInitiative();
  });

  // Rolling a new d20 for everyone
  $(document).off("click.rollinit").on("click.rollinit", "#roll-initiative", function () {
    $("#initiative-list li").each(function () {
      var value = rollD20();
      $(this).attr("data-init", value);
      $(this).find(".init-score").text(value);
    });
    sortInitiative();
  });

  // Moving to the next turn
  $(document).off("click.nextturn").on("click.nextturn", "#next-turn", function () {
    turn++;
    highlightTurn();
  });

  // Removing a combatant
  $(document).off("click.removeinit").on("click.removeinit", ".remove-init", function () {
    $(this).closest("li").remove();
    highlightTurn();
  });

  if ($("#initiative-list").length) {
    highlightTurn();
  }

  // >> Notes (notes.html)
  var notes = [];

  function loadNotes() {
    notes = loadData("tavernNotes") || [];
  }

  function saveNotes() {
    saveData("tavernNotes", notes, "Notes");
  }

  function todayText() {
    var d = new Date();
    var mm = ("0" + (d.getMonth() + 1)).slice(-2);
    var dd = ("0" + d.getDate()).slice(-2);
    return mm + "/" + dd + "/" + d.getFullYear();
  }

  function renderNotes() {
    var $list = $("#notes-list").empty();
    $("#note-count").text(notes.length + (notes.length === 1 ? " note" : " notes") + " saved");

    if (notes.length === 0) {
      $list.append($("<p></p>").text("No notes yet. Write your first one above."));
      return;
    }

    notes.forEach(function (note) {
      var $card = $("<article></article>").addClass("note");
      if (note.important) {
        $card.addClass("important");
      }
      $card.append($("<h3></h3>").text(note.title));
      $card.append($('<p class="note-meta"></p>').text(note.date + " | " + note.type + " | " + note.category));
      if (note.important) {
        $card.append($('<span class="note-tag"></span>').text("Important"));
      }
      if (note.followup) {
        $card.append($('<span class="note-tag"></span>').text("Follow Up"));
      }
      $card.append($('<p class="note-text"></p>').text(note.text));
      $card.append($('<button class="delete-note" aria-label="Delete note"></button>').attr("data-id", note.id).text("Delete"));
      $list.append($card);
    });
  }

  // Saving a new note
  $(document).off("submit.note").on("submit.note", "#note-form", function (event) {
    event.preventDefault();
    var title = $.trim($("#note-title").val());
    var text = $.trim($("#note-text").val());
    if (title === "" || text === "") {
      return;
    }
    notes.unshift({
      id: Date.now(),
      title: title,
      text: text,
      type: $("input[name='note_type']:checked").val(),
      category: $("#note-category").val(),
      important: $("#tag-important").is(":checked"),
      followup: $("#tag-followup").is(":checked"),
      date: todayText()
    });
    saveNotes();
    renderNotes();
    this.reset();
  });

  // Deleting one note
  $(document).off("click.deletenote").on("click.deletenote", ".delete-note", function () {
    var id = Number($(this).attr("data-id"));
    notes = notes.filter(function (note) {
      return note.id !== id;
    });
    saveNotes();
    renderNotes();
  });

  // Clearing every note after asking first
  $(document).off("click.clearnotes").on("click.clearnotes", "#clear-notes", function () {
    if (notes.length > 0 && window.confirm("Delete every note? This cannot be undone.")) {
      notes = [];
      saveNotes();
      renderNotes();
    }
  });

  // Showing saved notes when the page loads
  if ($("#note-form").length) {
    loadNotes();
    renderNotes();
  }
});
