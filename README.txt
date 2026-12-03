Assistentenfilter 2.2.0

Installation: ZIP entpacken, chrome://extensions öffnen, Entwicklermodus aktivieren und den Ordner Assistentenfilter über „Entpackte Erweiterung laden“ auswählen. Fobizz neu laden. Zum Aktualisieren einer bestehenden Installation die Dateien im bisherigen Ordner ersetzen und die Erweiterung neu laden.

Funktionen: farbige Assistentenlabels, dezente Trennlinien und kompakter, dauerhaft sichtbarer Filter in der Seitenleiste. Die ursprüngliche Reihenfolge, Menüs und Gestaltung bleiben erhalten. Der Filter gilt für die in der Seitenleiste geladenen Chats. Unbekannte Assistenten und normale KI-Chats werden nicht als bestimmtes Modell ausgegeben.

Die Erweiterung verwendet die interne fobizz-API im angemeldeten Browser und speichert Einstellungen lokal. Die Erweiterung sendet keine Daten an externe Dienste.

„Über [Assistentenname]“ zeigt im geöffneten Chat die verfügbaren Assistentendetails, darunter Beschreibung, hinterlegte Wissensdateien und aktivierte Werkzeuge. Die Anzeige hängt von den Berechtigungen des angemeldeten Kontos ab. „Assistenten öffnen“ fasst die verfügbaren Assistenten oberhalb des Chatverlaufs in einer Zeile zusammen.

Bei neuen Installationen ist der Filter standardmäßig aktiviert. Eine gespeicherte Einstellung bleibt erhalten. Das kleine Aktualisierungssymbol im Popup fordert eine manuelle Aktualisierung an.

Automatischer Start mit Wiederholungsversuchen bei fehlgeschlagenen API-Abfragen.

Version 2.1.0: Assistentenlabels auch in der allgemeinen Verlaufstabelle.
Assistentennamen werden anhand eindeutiger IDs aus vorhandenen Assistentenzeilen
oder verfügbaren API-Daten zugeordnet. Nicht zuordenbare Chats bleiben unverändert.
Gelöschte Inhalte werden standardmäßig ausgeblendet (Popup-Option).
Es werden keine Einträge auf dem Server gelöscht. Der Hauptschalter deaktiviert auch diese Funktionen.

2.1.1: Dezentere Checkbox im Popup; Assistentenlabels stehen oberhalb des Eintragstitels.

Die Popup-Kopfzeile zeigt die aktuelle Version aus dem Manifest an.

2.1.3: Dezente Zeitangabe der letzten Aktualisierung (updatedAt) oberhalb des Chattitels, in lokaler Zeitzone. Keine Angabe bei fehlenden API-Daten. Die Aktualisierung kann auch andere Änderungen als neue Nachrichten umfassen.

2.1.4: Relative Zeitangaben (Gerade eben, vor Minuten/Stunden/Tagen), rechts ausgerichtet. Automatische Anzeigeaktualisierung alle 15 Sekunden im sichtbaren Tab, ohne zusätzliche API-Abfragen.
