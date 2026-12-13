// Pixel landscape shared by the lobby and every game. Each ridge is built
// on an integer grid so the silhouette stays stepped at every viewport.
function ridge(depth: number) {
  const heights = Array.from({length: 160}, (_,i) => Math.round(
    108 + depth * 8 + 6 * Math.cos(i*.16 + depth*3) + 2 * Math.sin(i*.68)
    - Math.abs(i-80) * .35 + 5 * Math.sin(i*.36 - depth)));
  return 'M0 140' + heights.map((h,i) => 'V'+h+'H'+(i+1)*2).join('') + 'V140Z';
}
const ranges = [ridge(0), ridge(1), ridge(2)];
export function Skyline() {
  return <svg viewBox="0 0 320 140" preserveAspectRatio="none" shapeRendering="crispEdges"
    className="skyline" aria-hidden="true">
    <g className="stars">{Array.from({ length: 68 }, (_,i) =>
      <path key={i} d={'M'+((i*97+11)%320)+' '+((i*i*13+i*5+7)%85)+'h1v1h-1Z'}
        opacity={.3+(i%7)*.1} fill="#fff2c3"/>)}</g>
    <path d="M253 30h7v3h-5v4h-3v10h3v3h4v2h9v-3h4v5h-3v3h-5v2h-12v-2h-4v-3h-3v-4h-2V39h2v-4h3v-3h5Z" fill="#ffeac1"/>
    <g fill="#e2bbff" opacity=".45" className="clouds">
      <path d="M5 57h18v-3h6v-3h16v3h5v2h14v2H5ZM224 63h19v-3h12v-2h20v3h10v2h16v2h-77Z"/>
      <path d="M72 30h13v-3h13v2h14v2H72Zm204-13h16v-2h12v3h-28Z"/>
    </g>
    <path d={ranges[0]} fill="#7356a5"/>
    <path d={ranges[1]} fill="#453570"/>
    <g fill="#302755">
      {Array.from({length: 46},(_,i) => <path key={i} transform={'translate('+(i*7)+' '+(99-Math.round(Math.abs(i-23)*1.3)+i%4*3)+')'}
        d="M0 0h2v4h2v4h2v3H4v2h3v4h2v7h-5v20h-6V24h-5v-7h2v-4h3v-2h-2V8h2V4h2Z"/>)}
    </g>
    <path d="M12 109V66h-3v-4h4v-4h2v-5h2v-4h2v-6h2v6h2v4h2v5h2v4h4v4h-3v12h6v-6h5v5h6v-5h5v5h5v23Z" fill="#211c43"/>
    <path d="M19 48v-15h2v2h11v2h5v2H21v9Z" fill="#ff88b9"/>
    <path d="M18 68h3v6h-3zm5 13h2v4h-2zm15 4h3v4h-3z" fill="#ffcf77" className="stars"/>
    <path d={ranges[2]} fill="#100e27"/>
    <path d="M0 107h22v4h26v5h32v3h41v4h86v-5h58v-7h36v-5h19v34H0Z" fill="#100e27"/>
  </svg>;
}
