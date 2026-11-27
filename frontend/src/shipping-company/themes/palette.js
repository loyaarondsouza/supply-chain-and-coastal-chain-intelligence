// Project palette shared with the Port Authority app.
const s = (...v) => Object.fromEntries(['50','100','200','300','400','500','600','700','800','900','950'].map((k, i) => [k, v[i]]))
export default {
  'ink-black': s('#edf0f8','#dbe1f0','#b6c3e2','#92a5d3','#6d87c5','#496ab6','#3a5492','#2c3f6d','#1d2a49','#0f1524','#0a0f1a'),
  'deep-space-blue': s('#edf1f7','#dbe4f0','#b8c9e0','#94add1','#7092c2','#4d77b3','#3d5f8f','#2e476b','#1f3047','#0f1824','#0b1119'),
  'blue-slate': s('#eef3f6','#dee6ed','#bccddc','#9bb4ca','#799bb9','#5882a7','#466886','#354e64','#233443','#121a21','#0c1217'),
  'dusty-denim': s('#eff2f5','#dfe5ec','#bfcad9','#9fb0c6','#8096b3','#607b9f','#4d6380','#394a60','#263140','#131920','#0d1116'),
  eggshell: s('#f8f5ed','#f1ecda','#e2d9b6','#d4c691','#c6b26c','#b89f47','#937f39','#6e602b','#49401d','#25200e','#1a160a')
}
