// Tiny Dreamer's byte-level BPE. The trace is produced by the same
// operations as the IDs, so the visualizer can replay each actual join.
const DreamBPE=(()=>{
  const {special,byteIDs,pairs}=dreamVocabulary
  const encoder=new TextEncoder()
  const decoder=new TextDecoder('utf-8',{ignoreBOM:true})
  const strict=new TextDecoder('utf-8',{ignoreBOM:true,fatal:true})
  const bytesOf=[Array.from(encoder.encode(special))]
  byteIDs.forEach((id,byte)=>{bytesOf[id]=[byte]})
  const firstMerge=bytesOf.length
  const size=firstMerge+pairs.length
  const joins=new Map()
  pairs.forEach(([a,b],rank)=>{
    joins.set(a*size+b,firstMerge+rank)
    bytesOf.push(bytesOf[a].concat(bytesOf[b]))
  })

  function combine(bytes,merges){
    let pieces=bytes.map((byte,start)=>({id:byteIDs[byte],start,end:start+1}))
    while(pieces.length>1){
      let best=size
      for(let i=1;i<pieces.length;i++){
        const id=joins.get(pieces[i-1].id*size+pieces[i].id)
        if(id<best)best=id
      }
      if(best===size)break
      // An output can only participate in a later-ranked rule. Resolve
      // all occurrences of this pair in left-to-right order before rescanning.
      const [a,b]=pairs[best-firstMerge]
      const next=[]
      for(let i=0;i<pieces.length;i++){
        const piece=pieces[i]
        if(piece.id!==a||pieces[i+1]?.id!==b){
          next.push(piece)
          continue
        }
        const right=pieces[++i]
        merges.push({start:piece.start,mid:right.start,end:right.end,rank:best-firstMerge,id:best})
        next.push({start:piece.start,end:right.end,id:best})
      }
      pieces=next
    }
    return pieces
  }

  // ByteLevel with use_regex=true, no normalization or synthetic prefix
  // space. The last ordinary space in a run can belong to the next group.
  const pattern=/'s|'t|'re|'ve|'m|'ll|'d| ?\p{L}+| ?\p{N}+| ?[^\p{White_Space}\p{L}\p{N}]+|\p{White_Space}+(?!\P{White_Space})|\p{White_Space}+/gu
  function encode(text){
    const groups=[],tokens=[]
    function emit(fragment,start,isSpecial){
      const bytes=Array.from(encoder.encode(fragment))
      const merges=[]
      const parts=isSpecial?[{id:0,start:0,end:bytes.length}]:combine(bytes,merges)
      for(const part of parts){
        part.bytes=bytes.slice(part.start,part.end)
        part.group=groups.length
        tokens.push(part)
      }
      groups.push({text:fragment,start,end:start+fragment.length,bytes,merges,tokens:parts,special:isSpecial})
    }
    // The sole added token is recognized literally, before pre-tokenization.
    let offset=0
    for(const [i,section] of text.split(special).entries()){
      if(i>0){
        emit(special,offset,true)
        offset+=special.length
      }
      for(const match of section.matchAll(pattern))emit(match[0],offset+match.index,false)
      offset+=section.length
    }
    return {groups,tokens}
  }

  function decode(ids){
    const bytes=[]
    for(const id of ids){
      if(!Number.isInteger(id)||!bytesOf[id])throw new RangeError('Unknown Tiny Dreamer token')
      bytes.push(...bytesOf[id])
    }
    // A character may span several coins. Decode the full byte sequence once.
    return decoder.decode(Uint8Array.from(bytes))
  }

  function display(bytes){
    let value
    try{value=strict.decode(Uint8Array.from(bytes))}
    catch{
      // Incomplete UTF-8 is a valid token fragment. Show the actual octets.
      return Array.from(bytes,b=>b.toString(16).padStart(2,'0').toUpperCase()).join(' ')
    }
    return value.replace(/[\x00-\x20\x7F]/g,c=>{
      if(c==='\t')return '⇥'
      if(c==='\n')return '↵'
      if(c==='\x7F')return '␡'
      return String.fromCodePoint(0x2400+c.charCodeAt(0))
    })
  }
  return {encode,decode,display}
})()
