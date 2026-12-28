export const EXISTING_USER_ROUTES: Record<string, string> = {
  "bhavnagar@gmail.com": "/jobsummary",
  "bmcswippr@gmail.com": "/worksummary",
  "osc@swm.com": "/summary",
};

export const DAYWISE_DISTANCE_USERS = [
  "nasikwaste123@gmail.com",
  "nmc123@gmail.com",
] as const;

export const DAYWISE_DISTANCE_ROUTE = "/daywisedistance";

export const HMC_USERS = ["hmc@gmail.com"] as const;

export const HMC_ROUTE = "/jobdetails";

export const HMC_WELCOME_ROUTE = "/welcome";

export const MORBI_USERS = ["mmcshreeji@gmail.com"] as const;

export const MORBI_WELCOME_ROUTE = "/morbi";

export const MORBI_REPORTS_ROUTE = "/morbi/reports";

export const BARDOLI_USERS = ["karni.bardoli@ansitindia.com"] as const;

export const BARDOLI_WELCOME_ROUTE = "/bardoli";

export const BARDOLI_JOB_SUMMARY_ROUTE = "/bardoli/jobsummary";

export const GREEN_GLOBE_USERS = ["greenglobal@1136"] as const;

export const GREEN_GLOBE_ROUTE = "/greenglobe";

export const GREEN_GLOBE_TRAVEL_SUMMARY_ROUTE = "/greenglobe/travelsummary";

export function isGreenGlobeUser(email?: string | null) {
  return !!email && GREEN_GLOBE_USERS.some((user) => user === email.toLowerCase());
}

export function isDaywiseDistanceUser(email?: string | null) {
  return !!email && DAYWISE_DISTANCE_USERS.some((user) => user === email.toLowerCase());
}

export function isHmcUser(email?: string | null) {
  return !!email && HMC_USERS.some((user) => user === email.toLowerCase());
}

export function isMorbiUser(email?: string | null) {
  return !!email && MORBI_USERS.some((user) => user === email.toLowerCase());
}

export function isBardoliUser(email?: string | null) {
  return !!email && BARDOLI_USERS.some((user) => user === email.toLowerCase());
}

export function getLoginRedirectForEmail(email: string) {
  const normalizedEmail = email.toLowerCase();

  if (isDaywiseDistanceUser(normalizedEmail)) {
    return DAYWISE_DISTANCE_ROUTE;
  }

  if (isHmcUser(normalizedEmail)) {
    return HMC_WELCOME_ROUTE;
  }

  if (isMorbiUser(normalizedEmail)) {
    return MORBI_WELCOME_ROUTE;
  }

  if (isBardoliUser(normalizedEmail)) {
    return BARDOLI_JOB_SUMMARY_ROUTE;
  }

  if (isGreenGlobeUser(normalizedEmail)) {
    return GREEN_GLOBE_TRAVEL_SUMMARY_ROUTE;
  }

  return EXISTING_USER_ROUTES[normalizedEmail] || "/";
}

export function canAccessRoute(email: string | null | undefined, pathname: string) {
  if (!email) return false;

  const normalizedEmail = email.toLowerCase();
  const isDaywiseRoute = pathname.startsWith(DAYWISE_DISTANCE_ROUTE);
  const isHmcRoute =
    pathname === HMC_WELCOME_ROUTE || pathname.startsWith(HMC_ROUTE);
  const isMorbiRoute = pathname === MORBI_WELCOME_ROUTE || pathname.startsWith(`${MORBI_WELCOME_ROUTE}/`);
  const isBardoliRoute =
    pathname === BARDOLI_WELCOME_ROUTE ||
    pathname.startsWith(`${BARDOLI_WELCOME_ROUTE}/`);
  const isGreenGlobeRoute =
    pathname === GREEN_GLOBE_ROUTE || pathname.startsWith(`${GREEN_GLOBE_ROUTE}/`);

  if (isGreenGlobeUser(normalizedEmail)) {
    return isGreenGlobeRoute;
  }

  if (isDaywiseDistanceUser(normalizedEmail)) {
    return isDaywiseRoute;
  }

  if (isHmcUser(normalizedEmail)) {
    return isHmcRoute;
  }

  if (isMorbiUser(normalizedEmail)) {
    return isMorbiRoute;
  }

  if (isBardoliUser(normalizedEmail)) {
    return isBardoliRoute;
  }

  return (
    !isDaywiseRoute &&
    !isHmcRoute &&
    !isMorbiRoute &&
    !isBardoliRoute &&
    !isGreenGlobeRoute &&
    normalizedEmail in EXISTING_USER_ROUTES
  );
}
