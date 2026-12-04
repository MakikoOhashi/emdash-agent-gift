export const giftPresets = {
  none: { label: "なし", svg: "" },
  heart: {
    label: "ハート",
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#f26b87" d="M12 21 4 13C-2 7 7 0 12 7c5-7 14 0 8 6z"/></svg>',
  },
  star: {
    label: "星",
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#f5bc42" stroke="#f5bc42" stroke-linejoin="round" d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/></svg>',
  },
  flower: {
    label: "花",
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><g fill="#c49af1"><circle cx="12" cy="6" r="5"/><circle cx="18" cy="11" r="5"/><circle cx="16" cy="18" r="5"/><circle cx="8" cy="18" r="5"/><circle cx="6" cy="11" r="5"/></g><circle cx="12" cy="12" r="4" fill="#ffd66e"/></svg>',
  },
  coffee: {
    label: "コーヒーカップ",
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M17 9h2a3 3 0 0 1 0 6h-2M8 5c-2-2 2-2 0-4m5 4c-2-2 2-2 0-4M3 22h17" fill="none" stroke="#a96f53" stroke-width="2" stroke-linecap="round"/><path fill="#d3916f" d="M3 8h15v5a7.5 7.5 0 0 1-15 0z"/></svg>',
  },
} as const;

export type GiftSvg = keyof typeof giftPresets;
