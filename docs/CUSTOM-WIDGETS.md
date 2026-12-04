# Build your own widget (no code)

The **Data card** widget shows data from your own API: a website, a home server, a shop, anything that answers with JSON.

## 1. Add your API call
Settings › **API monitor** › add an endpoint: a name, the address, and (if needed) headers such as `Authorization: Bearer …`.
The address, headers and tokens stay on your computer; the phone never sees them. Press **Test** to see the reply.

## 2. Add the widget
Pages › **+ Add** › **Data card (build your own)**. Fill in:

| Setting | What it does |
|---|---|
| API call id | The id of the endpoint from step 1 |
| Look | Big value, Gauge, List, Text or Status light |
| What to show | A template, e.g. `{{main.temp\|round}}°C in {{name}}` |
| Small line | A second line under it |
| List path / one row | For lists: the array (e.g. `data.orders`) and a row template (`{{title}} {{total}}`) |
| Number | For the gauge and the colours: the number's path (e.g. `main.temp`) |
| Orange / red at or above | Turns the value orange or red |

## Templates
`{{field}}` is replaced by a value from the reply. `a.b.0.c` goes into objects (`a`, `b`) and array positions (`0`).

- `{{items.length}}`: how many items.
- Filters, chained with `|`: `round`, `round1`, `round2`, `upper`, `lower`, `percent` (0.42 → 42%), `bytes`, `duration` (seconds → 1d 2h), `ago` (a date → "5 min ago"), `date`, and `default:text` for a missing value.
- In a list row: `{{.}}` is the whole item and `{{@index}}` its position.

Example, for a reply of `{"orders":[{"title":"#1042","total":59.9}]}`: look **List**, list path `orders`, row `{{@index}}. {{title}} · {{total|round}} €`.

## Where it lives
- Widget: `android/app/src/main/assets/www/widgets/datacard.js`; templates: `datacard-template.js` (tested with node).
- Agent: `ApiMonitorService.cs` (`/api/apimon?id=…&full=1`).
- Need real code? The **Custom HTML** widget runs your own HTML and JavaScript in a sandbox.
