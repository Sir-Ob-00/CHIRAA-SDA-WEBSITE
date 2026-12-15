// Local preprocessing only. Originals are never modified.
export async function prepareMembershipImage(buffer,rotation=0) {
  const sharp=(await import('sharp')).default
  const oriented=await sharp(buffer,{limitInputPixels:40000000}).rotate().rotate(rotation).removeAlpha().toBuffer()
  const small=await sharp(oriented).resize({width:360,height:520,fit:'inside'}).grayscale().raw().toBuffer({resolveWithObject:true})
  const {width,height}=small.info
  const corners=[null,null,null,null], best=[Infinity,-Infinity,Infinity,-Infinity]
  let light=0
  for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(small.data[y*width+x]>215) {
    light++
    const sum=x+y,diff=x-y
    if(sum<best[0]){best[0]=sum;corners[0]=[x,y]}
    if(diff>best[1]){best[1]=diff;corners[1]=[x,y]}
    if(diff<best[2]){best[2]=diff;corners[3]=[x,y]}
    if(sum>best[3]){best[3]=sum;corners[2]=[x,y]}
  }
  let aligned=oriented
  // Perspective correction is attempted only when all four paper corners are distinct.
  const distinct=new Set(corners.filter(Boolean).map(point=>point.join(','))).size===4
  if(distinct && light/(width*height)>0.35 && light/(width*height)<0.94) {
    const image=await sharp(oriented).resize({width:1400,height:2000,fit:'inside'}).ensureAlpha().raw().toBuffer({resolveWithObject:true})
    const points=corners.map(([x,y])=>[x/width*image.info.width,y/height*image.info.height])
    const outWidth=1191,outHeight=1684
    const equations=[]
    const destinations=[[0,0],[outWidth,0],[outWidth,outHeight],[0,outHeight]]
    for(let index=0;index<4;index++) {
      const [x,y]=destinations[index],[u,v]=points[index]
      equations.push([x,y,1,0,0,0,-u*x,-u*y,u],[0,0,0,x,y,1,-v*x,-v*y,v])
    }
    let valid=true
    for(let column=0;column<8;column++) {
      let pivot=column
      for(let row=column+1;row<8;row++)if(Math.abs(equations[row][column])>Math.abs(equations[pivot][column]))pivot=row
      if(Math.abs(equations[pivot][column])<1e-8){valid=false;break}
      ;[equations[pivot],equations[column]]=[equations[column],equations[pivot]]
      const divisor=equations[column][column]
      for(let entry=column;entry<9;entry++)equations[column][entry]/=divisor
      for(let row=0;row<8;row++)if(row!==column){const scale=equations[row][column];for(let entry=column;entry<9;entry++)equations[row][entry]-=scale*equations[column][entry]}
    }
    if(valid) {
      const h=equations.map(row=>row[8]),pixels=Buffer.alloc(outWidth*outHeight*4,255)
      for(let y=0;y<outHeight;y++)for(let x=0;x<outWidth;x++) {
        const divisor=h[6]*x+h[7]*y+1,u=(h[0]*x+h[1]*y+h[2])/divisor,v=(h[3]*x+h[4]*y+h[5])/divisor
        const left=Math.floor(u),top=Math.floor(v)
        if(left<0 || top<0 || left+1>=image.info.width || top+1>=image.info.height)continue
        const dx=u-left,dy=v-top,offset=(y*outWidth+x)*4
        for(let channel=0;channel<3;channel++)pixels[offset+channel]=Math.round(image.data[(top*image.info.width+left)*4+channel]*(1-dx)*(1-dy)+image.data[(top*image.info.width+left+1)*4+channel]*dx*(1-dy)+image.data[((top+1)*image.info.width+left)*4+channel]*(1-dx)*dy+image.data[((top+1)*image.info.width+left+1)*4+channel]*dx*dy)
      }
      aligned=await sharp(pixels,{raw:{width:outWidth,height:outHeight,channels:4}}).png().toBuffer()
    }
  }
  const projection=await sharp(aligned).resize({width:500,height:707,fit:'fill'}).grayscale().raw().toBuffer()
  const dark=[]
  for(let y=0;y<707;y++)for(let x=0;x<500;x++)if(projection[y*500+x]<110)dark.push([x-250,y-353])
  const scores=[]
  for(const angle of [-3,-2,-1,0,1,2,3]) {
    const radians=angle*Math.PI/180,bins=new Uint32Array(1300)
    for(const [x,y]of dark){const row=Math.round(x*Math.sin(radians)+y*Math.cos(radians))+650;if(row>=0&&row<bins.length)bins[row]++}
    let score=0;for(const count of bins)score+=Math.max(0,count-150)**2
    scores.push({angle,score})
  }
  const baseline=scores.find(item=>item.angle===0).score,skewCandidate=scores.sort((a,b)=>b.score-a.score)[0]
  if(skewCandidate.angle!==0 && skewCandidate.score>baseline*1.08)aligned=await sharp(aligned).rotate(skewCandidate.angle,{background:'#ffffff'}).resize({width:1786,height:2526,fit:'cover'}).png().toBuffer()
  return sharp(aligned).resize({width:1786,height:2526,fit:'fill'}).grayscale().normalize().median(3).sharpen().png().toBuffer()
}
