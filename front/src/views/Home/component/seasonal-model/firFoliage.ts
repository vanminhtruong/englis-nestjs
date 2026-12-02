import { TAU, add, blend, polar, random, type Color, type Mesh, type Vec } from './mesh'

/**
 * Secondary growth under the original tips. Every foliage face is a needle;
 * the deeper shoots overlap in 3D instead of forming a solid crown surface.
 */
export function addFirInterior(
  mesh: Mesh,
  crown: (heightRatio: number) => number,
  palette: readonly Color[],
  shaded: Color,
  twig: Color,
) {
  // Keep this sequence independent of the silhouette, fairy lights and ornaments.
  const rand = random(437)
  const goldAngle = 2.399963
  for (let band = 0; band < 20; band++) {
    const y = -.925 + band * .113
    const ratio = Math.max(0, (y + .84) / 2.19)
    const radius = crown(ratio)
    // Short, upward-facing growth between whorls breaks the view through to
    // the bark. These are individual needles, not a surface laid over the trunk.
    const nearSap = blend(palette[2]!,shaded,.48)
    for (let shoot = 0; shoot < 9; shoot++) {
      const angle = shoot*TAU/9 + (band+.55)*goldAngle
      const base = y + .042 + .019*Math.sin(shoot*2.08+band)
      const extent = radius*(.27+.075*Math.sin(shoot*1.91+band))
      const root = polar(Math.min(.023,radius*.16),base,angle)
      const end = polar(extent,base+.026,angle+.075)
      mesh.tri(root, end, add(end,polar(.0022,0,angle+1.57)), blend(twig,nearSap,.53),.11)
      for(let blade=0;blade<9;blade++){
        const t=.22+blade*.083, side=blade%2 ? -1 : 1
        const foot=polar(extent*t+.012,base+t*.018,angle+.075*t)
        const head=angle+side*(.43+(blade%3)*.36)
        const length=Math.min(radius*.24,.108)*(1-.38*t)
        const rise=(.091*Math.sin(blade*2.74+shoot*.68)+.018)*(1-.43*ratio)
        const leaf=add(foot,polar(length,rise,head))
        const edge=polar(Math.max(.0038,length*.135),.004,head+1.57)
        mesh.tri(add(foot,edge),leaf,add(foot,polar(length*.116,-.002,head-1.57)),
          blend(nearSap,palette[3]!,.16+(blade%3)*.15),.15)
      }
    }
    // Small shoots anchored at the bark hide the remaining gaps from low and
    // side angles. Keep them well inside the existing outline.
    for(let shoot=0;shoot<9;shoot++){
      const heading=shoot*TAU/9+(band+.91)*goldAngle
      const level=y-(band===0 ? .062 : .027)+.024*Math.sin(shoot*2.6+band)
      const root=polar(Math.min(.047,radius*.19),level,heading)
      const tip=add(root,polar(radius*.19,.033,heading+.13))
      mesh.tri(root,tip,add(tip,polar(.002,0,heading+1.57)),blend(twig,nearSap,.62),.1)
      for(let leaf=0;leaf<7;leaf++){
        const t=.11+leaf*.12,s=leaf%2 ? -1 : 1
        const attach=add(root,polar(radius*.19*t,.033*t,heading+.13*t))
        const angle=heading+s*(.54+.68*Math.sin(leaf*2.2+shoot))
        const reach=Math.min(.091,radius*.25)*(1-.23*t)
        const rise=(.026+.057*Math.sin(leaf*2.92+band+shoot*.31))*(1-.43*ratio)
        const point=add(attach,polar(reach,rise,angle))
        mesh.tri(add(attach,polar(reach*.12,.004,angle+1.57)),point,
          add(attach,polar(reach*.16,-.004,angle-1.57)),
          blend(nearSap,palette[3]!,.20+.15*(leaf%3)),.14)
      }
    }
    const count = 14 - Math.floor(ratio * 6)
    for (let branch = 0; branch < count; branch++) {
      const azimuth = branch * TAU / count + band * goldAngle + (rand() - .5) * .25
      const level = y + (rand() - .5) * .072
      const length = radius * (.60 + rand() * .12)
      const bend = (rand() - .5) * .29
      const sap = palette[(branch + band) % palette.length]!
      const stem = (t:number):Vec =>
        polar(Math.min(.026,radius*.13) + t * length, level + t * (.034 * ratio - .025) - .017 * Math.sin(t * Math.PI), azimuth + bend * t)

      // A thin woody rachis supports the diagonal shoots.
      let previous = stem(0)
      for (let node = 0; node < (ratio>.62 ? 4 : 5); node++) {
        const t = .19 + node * .169
        const origin = stem(t)
        const direction = azimuth + bend * t
        mesh.tri(previous, add(origin, polar(.0026,0,direction+1.57)), origin, blend(twig,shaded,.57),.1)
        previous = origin
        for (const side of [-1,1]) {
          const heading = direction + side * (.63 + rand() * .46)
          const span = length * (.28 - .16 * t) + .021 * (1-ratio)
          const lift = (rand() - .48) * .071 + (node % 2 ? .010 : -.008)
          const at = (f:number):Vec => add(origin, polar(span * f, lift * f + .018 * f * f, heading + side * .18 * f))
          const twigTip = at(.91)
          mesh.tri(origin, add(twigTip,polar(.0019,0,heading+1.57)), twigTip, blend(twig,sap,.38),.1)

          for (let needle = 0; needle < 5; needle++) {
            const f = .12 + needle * .173
            const foot = at(f)
            const splay = needle % 2 ? -1 : 1
            const bearing = heading + splay * (.64 + rand() * .95)
            const bladeLength = (.050 + .046 * (1-f)) * (.57 + .43 * Math.sqrt(radius)) * (.82 + .29 * rand())
            const pitch = (.073 * (rand() - .40) + .022 * splay) * (1 - .49 * ratio)
            const tip = add(foot, polar(bladeLength, pitch, bearing))
            const reach = Math.hypot(tip[0],tip[2])
            if(reach>radius*.81){
              tip[0] *= radius*.81/reach
              tip[2] *= radius*.81/reach
            }
            const width = bladeLength * (.115 + rand() * .049)
            const left = add(foot, polar(width,-pitch*.11,bearing+1.57))
            const right = add(foot, polar(width*.72,pitch*.13,bearing-1.57))
            const surface = blend(sap, shaded, .12 + rand() * .35)
            // Fold the most exposed blades along a narrow midrib. Deeper blades
            // only need one face at this viewing distance.
            if ((needle + node + branch) % 6 === 0) {
              const spine = add(foot, polar(bladeLength*.29, pitch*.26+.006, bearing))
              mesh.tri(left, tip, spine, surface, .18)
              mesh.tri(spine, tip, right, blend(surface,shaded,.20), .14)
            } else {
              mesh.tri(left, tip, right, surface, .15)
            }
          }
        }
      }
    }
  }
}
