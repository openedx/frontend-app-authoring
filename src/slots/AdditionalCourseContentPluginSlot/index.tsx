// FB-TODO(plugin-slots): port to the Slot API (F8)
import { PluginSlot } from '@openedx/frontend-plugin-framework/dist';

export const AdditionalCourseContentPluginSlot = () => (
  <PluginSlot
    id="org.openedx.frontend.authoring.additional_course_content_plugin.v1"
    idAliases={['additional_course_content_plugin']}
  />
);
