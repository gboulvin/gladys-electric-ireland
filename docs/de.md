# Electric Ireland

Smart-TOU-Tarife (Nacht / Boost / Tag) und täglicher Stromverbrauch Ihres Electric-Ireland-Kontos. Cloud-Dienst, nur Irland.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Electric Ireland** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist.

## Konfiguration

Öffnen Sie den Tab **Konfiguration** und geben Sie E-Mail, Passwort und Kontonummer Ihres Electric-Ireland-Onlinekontos ein (die Nummer auf Ihrer Rechnung). Passen Sie die Smart-TOU-Zeiten (irische Zeit) an, falls Ihr Tarif abweicht: Nacht 23-8 und Boost 2-4 als Standard. Nutzen Sie **Verbindung testen** und speichern Sie.

## Verwendung

Fügen Sie im Entdeckungs-Tab das Gerät **Electric Ireland** hinzu. Es zeigt den letzten vollständigen Tag: den Gesamtverbrauch (mit Verlauf, nutzbar im Energie-Dashboard von Gladys) und die kWh der Tarife Nacht, Boost und Tag. Electric Ireland veröffentlicht die Daten verzögert, meist am Folgetag. Der aktuelle Tarif wird lokal anhand der Uhr berechnet.

## Szenen und Dashboards

- **Auslöser „Tarifwechsel“**: wird ausgelöst, wenn der Tarif wechselt (Nacht, Boost, Tag); nach neuem Tarif filterbar.
- **Auslöser „Neue Verbrauchsdaten“**: ein neuer Tag wurde veröffentlicht; liefert Datum und kWh je Tarif.
- **Aktion „Verbrauch aktualisieren“**: liest das Konto jetzt und liefert die kWh des letzten Tages und den aktuellen Tarif.
- **Widget „Electric Ireland“**: aktueller Tarif, nächster Wechsel, Verbrauch des letzten Tages und eine Aktualisieren-Taste.

## Grenzen

Electric Ireland hat keine öffentliche API: die Integration liest das Kundenportal, das sich ohne Vorankündigung ändern kann. Ihr Passwort wird von Gladys gespeichert und nie protokolliert.

## Hilfe

Fragen oder Probleme? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-electric-ireland/issues).
