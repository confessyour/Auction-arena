// SAMPLE DATA: ratings are approximate, made up for gameplay. No photos bundled (fallback avatars are used).
// To add real photos, set `img` + `credit` (e.g. Wikimedia Commons URL + licence). Import more players via data/*.json (see README).
const ipl = [
  ['Virat Kohli','India','BAT',2,92],['Rohit Sharma','India','BAT',2,90],['Jasprit Bumrah','India','BOWL',2,94],
  ['MS Dhoni','India','WK',2,85],['Rishabh Pant','India','WK',2,88],['Hardik Pandya','India','AR',2,89],
  ['Ravindra Jadeja','India','AR',2,88],['Suryakumar Yadav','India','BAT',2,91],['Shubman Gill','India','BAT',2,89],
  ['Rashid Khan','Afghanistan','BOWL',2,93],['Jos Buttler','England','WK',2,91],['Pat Cummins','Australia','BOWL',2,90],
  ['Andre Russell','West Indies','AR',1.5,87],['Travis Head','Australia','BAT',2,88],['Mohammed Siraj','India','BOWL',1.5,85],
  ['Yuzvendra Chahal','India','BOWL',1,84],['KL Rahul','India','WK',2,89],['Trent Boult','New Zealand','BOWL',1.5,86],
  ['Sunil Narine','West Indies','AR',1.5,86],['Kuldeep Yadav','India','BOWL',1,85],
].map((a,i)=>({id:'i'+i,name:a[0],nat:a[1],role:a[2],base:a[3],rating:a[4],overseas:a[1]!=='India',
  stats:{Role:{BAT:'Batter',BOWL:'Bowler',AR:'All-rounder',WK:'Wicketkeeper'}[a[2]]}}));

const fb = [
  ['Kylian Mbappé','France',27,'ST',91,97,90,80,92,36,78],['Erling Haaland','Norway',26,'ST',91,89,93,66,80,45,88],
  ['Jude Bellingham','England',23,'CM',90,80,85,85,88,78,82],['Vinícius Jr','Brazil',26,'LW',90,95,83,80,92,29,69],
  ['Mohamed Salah','Egypt',34,'RW',89,89,90,84,90,45,75],['Harry Kane','England',33,'ST',90,68,94,86,84,44,82],
  ['Kevin De Bruyne','Belgium',35,'CAM',89,70,86,94,86,64,78],['Rodri','Spain',30,'CDM',91,62,80,88,82,87,86],
  ['Virgil van Dijk','Netherlands',35,'CB',89,77,60,70,72,90,86],['Alisson','Brazil',33,'GK',89,50,20,80,55,40,85],
  ['Thibaut Courtois','Belgium',34,'GK',89,45,20,75,55,40,88],['Rúben Dias','Portugal',29,'CB',88,66,40,66,66,89,86],
  ['Trent Alexander-Arnold','England',27,'RB',86,75,72,89,80,76,72],['Theo Hernández','France',28,'LB',85,92,75,78,84,76,80],
  ['Pedri','Spain',23,'CM',86,78,72,88,90,70,60],['Bukayo Saka','England',25,'RW',87,84,82,83,88,66,70],
  ['Jamal Musiala','Germany',23,'CAM',87,82,78,84,92,56,64],['Lautaro Martínez','Argentina',28,'ST',88,80,88,76,86,48,80],
  ['Federico Valverde','Uruguay',28,'CM',88,88,82,82,84,80,88],['William Saliba','France',25,'CB',87,80,48,72,74,88,84],
  ['Achraf Hakimi','Morocco',27,'RB',85,95,74,80,84,76,78],['Alphonso Davies','Canada',25,'LB',83,96,64,76,85,74,76],
].map((a,i)=>({id:'f'+i,name:a[0],nat:a[1],age:a[2],pos:a[3],rating:a[4],base:Math.round(a[4]/8),
  stats:{PAC:a[5],SHO:a[6],PAS:a[7],DRI:a[8],DEF:a[9],PHY:a[10]}}));

module.exports = { ipl, football: fb };
