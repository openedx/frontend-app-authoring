/** The props every widget in the course app settings slot receives. */
export interface CourseAppSettingsSlotProps {
  /** The course app's ID, as the backend sends it and as the route has it (`:appId`): `calculator`, `ora_settings`, ... */
  courseAppId: string;
  /** The key of the course whose app it is. */
  courseId: string;
  /** Closes the settings: back to the Pages & Resources page. */
  onClose: () => void;
}
