// These logos are full-color raster images, so they are stored here as PNGs rather than being
// rendered via Paragon's (monochrome, SVG-only) <Icon> component.
import bbbLogo from './assets/bbb.png';
import googleMeetLogo from './assets/google-meet.png';
import microsoftTeamsLogo from './assets/microsoft-teams.png';
import zoomLogo from './assets/zoom.png';

export const iconsSrc = {
  googleMeet: googleMeetLogo,
  microsoftTeams: microsoftTeamsLogo,
  zoom: zoomLogo,
  bigBlueButton: bbbLogo,
};

export const providerNames = {
  zoom: 'Zoom',
  big_blue_button: 'BigBlueButton',
};

export const bbbPlanTypes = {
  free: 'Free',
  commercial: 'Commercial/self-hosted',
};
