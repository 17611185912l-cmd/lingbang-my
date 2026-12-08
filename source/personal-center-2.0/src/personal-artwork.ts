import profile from "/assets/invitation/profile.svg?raw";
import services from "/assets/invitation/services.svg?raw";
import creator from "/assets/invitation/creator.svg?raw";
import settings from "/assets/invitation/settings.svg?raw";
import logout from "/assets/invitation/logout.svg?raw";
import pageTitle from "/assets/invitation/page-title.svg?raw";
import capsule from "/assets/invitation/miniprogram-capsule.svg?raw";
import bottomTabs from "/assets/invitation/bottom-tabs.svg?raw";
import membershipOpen from "/assets/membership/profile-membership-open.svg?raw";
import membershipStatus from "/assets/membership/profile-membership-status.svg?raw";
import membershipRenew from "/assets/membership/profile-membership-renew.svg?raw";

// Bundle the small, critical artwork with the page so independent image requests
// cannot leave whole sections missing. Dimensions also reserve space while decoding.
const svgSource = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
export const personalArtwork = {
  profile: { src: svgSource(profile), width: 375, height: 88 },
  services: { src: svgSource(services), width: 375, height: 148 },
  creator: { src: svgSource(creator), width: 375, height: 140 },
  settings: { src: svgSource(settings), width: 375, height: 262 },
  logout: { src: svgSource(logout), width: 375, height: 74 },
  pageTitle: { src: svgSource(pageTitle), width: 75, height: 22 },
  capsule: { src: svgSource(capsule), width: 87, height: 32 },
  bottomTabs: { src: svgSource(bottomTabs), width: 375, height: 56 },
  membershipOpen: { src: svgSource(membershipOpen), width: 343, height: 44 },
  membershipStatus: { src: svgSource(membershipStatus), width: 79, height: 17 },
  membershipRenew: { src: svgSource(membershipRenew), width: 343, height: 44 },
};

export type PersonalSectionImage = "services" | "creator" | "settings" | "logout";
