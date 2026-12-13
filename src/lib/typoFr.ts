/** Espaces insécables du français : « 35 % », « 22 950 € », « pourquoi ? ». */
export const typo = (s: string) => s.replace(/ ([:?!;%€»])/g, " $1").replace(/(\d) (\d{3})/g, "$1 $2");
