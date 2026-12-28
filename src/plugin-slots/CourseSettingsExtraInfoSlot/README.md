# Course Settings Extra Info Slot

### Slot ID: `org.openedx.frontend.authoring.settings_extra_info.v1`

## Description

This slot is used to add custom content to the course settings page (Schedule & Details),
rendered directly below the course basic details section and above the pacing, schedule,
and credit sections.

## Example

![Course Settings Extra Info](./images/course_settings_extra_info.png)

The following `env.config.jsx` displays a custom widget on the course settings page.

```js
import {
  DIRECT_PLUGIN,
  PLUGIN_OPERATIONS,
} from "@openedx/frontend-plugin-framework";

const config = {
  pluginSlots: {
    "org.openedx.frontend.authoring.settings_extra_info.v1": {
      keepDefault: true,
      plugins: [
        {
          op: PLUGIN_OPERATIONS.Insert,
          widget: {
            id: "custom-settings-info",
            type: DIRECT_PLUGIN,
            RenderWidget: () => (
              <div>
                <h2 className="lead">Additional information</h2>
                <p>Additional course information here</p>
              </div>
            ),
          },
        },
      ],
    },
  },
};

export default config;
```
