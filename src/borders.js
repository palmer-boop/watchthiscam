// The border crossings we have cams of, as pairs of towns. build.js uses this list for the groups on /theme/border-crossings and for the table with the
// official waiting times on the pages of these cams; functions/api/border.js (through fn-data/borders.js) asks only for the crossings named here.
//   key    short name of the pair (stays as it is)
//   city   the page of this pair, if it has one (see CITIES in build.js)
//   re     which of the cams on /theme/border-crossings belong to it, by name
//   rows   [what we call the crossing, its number at US Customs and Border Protection (https://bwt.cbp.gov), its name in the list of the Canada Border Services Agency]
module.exports = [
  { key: 'juarez', name: 'Ciudad Juárez and El Paso', city: 'ciudad-juarez', re: /^Ciudad Juárez: |^Guadalupe, Mexico: the border bridge/, rows: [
    ['Córdova-Américas, the free bridge', '240201'], ['Paso del Norte', '240202'], ['Zaragoza (Ysleta)', '240203'], ['Lerdo (Stanton Street)', '240204'], ['Guadalupe (Tornillo)', '240401']] },
  { key: 'vancouver', name: 'Vancouver and Washington State', city: 'vancouver-border-crossings', re: /^(Peace Arch|Pacific Highway|Aldergrove|Abbotsford) border crossing: |^(Blaine|Sumas), Washington: /, rows: [
    ['Peace Arch', '300402', 'Douglas'], ['Pacific Highway', '300401', 'Pacific Highway'], ['Aldergrove and Lynden', '302301', 'Aldergrove'], ['Abbotsford and Sumas', '300901', 'Abbotsford-Huntingdon']] },
  { key: 'niagara', name: 'Fort Erie and Buffalo', city: 'peace-bridge', re: /^Peace Bridge: |^Fort Erie: Peace Bridge/, rows: [
    ['Peace Bridge', '090101', 'Peace Bridge'], ['Rainbow Bridge, Niagara Falls', '090102', 'Rainbow Bridge'], ['Lewiston-Queenston Bridge', '090104', 'Queenston-Lewiston Bridge']] },
  { key: 'acuna', name: 'Ciudad Acuña and Del Rio', city: 'ciudad-acuna-and-del-rio', re: /^Ciudad Acuña: .*bridge/, rows: [['Acuña to Del Rio', '230201']] },
  { key: 'piedras-negras', name: 'Piedras Negras and Eagle Pass', re: /^Piedras Negras: /, rows: [['Bridge 1', '230301'], ['Bridge 2', '230302']] },
  { key: 'agua-prieta', name: 'Agua Prieta and Douglas, Arizona', re: /^Agua Prieta: /, rows: [['Agua Prieta to Douglas', '260101']] },
  { key: 'singapore', name: 'Singapore and Johor', city: 'woodlands-and-tuas-checkpoints', re: /^(Woodlands|Tuas)\b/ },
];
