export interface HospitalPhoto {
  src: string;
  alt: string;
}

const BASE = import.meta.env.BASE_URL;

const PHOTO_MAP: Record<number, HospitalPhoto> = {
  1: {
    src: `${BASE}images/hospital-1.webp`,
    alt: 'Morning beach run along the wooden boardwalk at Wrightsville Beach, Wilmington NC',
  },
  2: {
    src: `${BASE}images/hospital-2.webp`,
    alt: 'Pastel coastal cottages and palm-lined ocean boardwalk at Folly Beach, Charleston SC',
  },
  3: {
    src: `${BASE}images/hospital-3.webp`,
    alt: 'Sunlit pastel historic townhouses and palmettos in downtown Charleston, SC',
  },
  4: {
    src: `${BASE}images/hospital-4.webp`,
    alt: 'Blooming azaleas, live oaks, and outdoor cafe path in Summerville, SC',
  },
  5: {
    src: `${BASE}images/hospital-5.webp`,
    alt: 'Sunlit Lowcountry wooden dock and kayakers on calm blue water in Beaufort, SC',
  },
  6: {
    src: `${BASE}images/hospital-6.webp`,
    alt: 'Sunlit moss-draped historic square and iced coffee walk in Savannah, GA',
  },
  7: {
    src: `${BASE}images/hospital-7.webp`,
    alt: 'Pastel beach cruisers, palms, and turquoise surf at Neptune Beach, Jacksonville FL',
  },
  8: {
    src: `${BASE}images/hospital-8.webp`,
    alt: 'Golden morning yoga walk along the palm-lined boardwalk at Atlantic Beach, FL',
  },
  9: {
    src: `${BASE}images/hospital-9.webp`,
    alt: 'Sunrise runners along the oceanfront boardwalk in Myrtle Beach, SC',
  },
  10: {
    src: `${BASE}images/hospital-10.webp`,
    alt: 'Sunlit historic riverfront marina with sailboats and pastel cottages in New Bern, NC',
  },
};

export function getHospitalPhoto(rank: number): HospitalPhoto {
  return (
    PHOTO_MAP[rank] ?? {
      src: `${BASE}images/hospital-1.webp`,
      alt: 'Sunlit Southeast coastal beach morning',
    }
  );
}
