export interface FootprintStop {
  id: string;
  roman: string;
  tag: string;
  place: string;
  cn: string;
  what: string;
  aura: string;
  width: number;
  height: number;
  alt: string;
  href?: string;
  linkLabel?: string;
  whyLabel?: string;
  whyText?: string;
}

export const footprintStops: FootprintStop[] = [
  {
    id: "xiamen",
    roman: "i",
    tag: "ORIGIN",
    place: "Xiamen",
    cn: "厦门",
    what: "where i grew up",
    aura: "rgba(56, 138, 178, 0.14)",
    width: 810,
    height: 658,
    alt: "Low-poly 3D diorama of Xiamen coastal villa and lighthouse",
    href: "/projects/#xiamen-12345",
    linkLabel: "12345 study"
  },
  {
    id: "shaxian",
    roman: "ii",
    tag: "2018",
    place: "Shaxian",
    cn: "沙县",
    what: "high school",
    aura: "rgba(47, 125, 104, 0.13)",
    width: 839,
    height: 623,
    alt: "Low-poly 3D diorama of Shaxian high school by the river and hills"
  },
  {
    id: "beijing",
    roman: "iii",
    tag: "2021",
    place: "Beijing",
    cn: "北京",
    what: "college · CAU 中国农业大学",
    aura: "rgba(214, 152, 48, 0.16)",
    width: 804,
    height: 619,
    alt: "Low-poly 3D diorama of CAU hall and floodlit basketball court",
    whyLabel: "why Beijing?",
    whyText: "Left the island at 18 for sociology, rural fieldwork, and late-night hoops."
  },
  {
    id: "shenzhen",
    roman: "iv",
    tag: "2025",
    place: "Shenzhen",
    cn: "深圳",
    what: "grad school · CUHK-SZ 香港中文大学（深圳）",
    aura: "rgba(40, 120, 168, 0.14)",
    width: 718,
    height: 654,
    alt: "Low-poly 3D diorama of CUHK-Shenzhen tower by coastal cliffs",
    href: "/projects/urai-lab/",
    linkLabel: "URAI case",
    whyLabel: "why Shenzhen?",
    whyText: "Back to the southern sea for computational social science & multimodal AI."
  },
  {
    id: "guangzhou",
    roman: "v",
    tag: "2026",
    place: "Guangzhou",
    cn: "广州",
    what: "NetEase Games",
    aura: "rgba(206, 56, 40, 0.13)",
    width: 790,
    height: 671,
    alt: "Low-poly 3D diorama of Canton Tower, game studio, and street court",
    href: "/projects/netease-ai-workflow/",
    linkLabel: "case study",
    whyLabel: "why Guangzhou?",
    whyText: "To bring AI workflows into live game operations."
  }
];
