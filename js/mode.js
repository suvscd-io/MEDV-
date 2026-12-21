// Which app this page is. The main address is the real app: real position, real pharmacies, official prices, nothing invented.
// /demo/ (demo/index.html, written by tools/build_sw.py) is the buying demo for the jury and the videos: example machines,
// stock, payment and the pharmacist call, each labelled. The two keep their saved data apart.
export const DEMO = typeof window !== 'undefined' && !!window.MEDV_DEMO;
