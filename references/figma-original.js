/* Offline Iris Figma composer. References supply bounded attributes, never artwork or layer geometry. */
const FigmaOriginal = (() => {
  const roles = ['palette', 'structure', 'detail'];
  const validHex = value => /^#[A-Fa-f0-9]{6}$/.test(value);
  const vocabulary = [
    {id:'framework',test:/agentic framework|ai (?:agent |agentic )?framework|frameworks? for ai agents/i,name:'Agent Frameworks',action:'Compare frameworks',sections:['Framework catalog','Integrations','Implementation'],sub:'Compare frameworks by orchestration, model support and deployment before choosing a stack.',items:['Agent orchestration','Model integrations','Deployment options']},

    {id:'sky', test:/observator|astronom|telescope|stargaz|planetarium/i, name:'Observatory', action:'Plan a viewing', sections:['Observation guide','Sky conditions','Viewing location'], sub:'Choose what to look for and when to look up.', items:['Horizon','Transit','Set']},
    {id:'event', test:/conference|festival|summit|workshop|meetup|event|programme/i, name:'Field Session', action:'View the programme', sections:['Programme','Speakers','Venue'], sub:'Find a session, see who is hosting, and plan your visit.', items:['Arrival','Opening session','Discussion']},
    {id:'market', test:/catalog|market|shop|store|ceramic|furniture|bakery|menu|product|gallery/i, name:'Open Collection', action:'Browse the collection', sections:['New arrivals','The collection','About the makers'], sub:'Browse the collection and find the pieces you want to revisit.', items:['01 / Discover','02 / Compare','03 / Save']},
    {id:'work', test:/dashboard|planner|tracker|schedule|tool|manage|workspace|app|board/i, name:'Field Desk', action:'Create an entry', sections:['Up next','In progress','Completed'], sub:'See what needs attention, then move the next item forward.', items:['Queued','Active','Review']},
    {id:'field', test:/$/, name:'Field Notes', action:'Explore the guide', sections:['Overview','Details','Get in touch'], sub:'Start here, then explore the details in the order that suits you.', items:['Start here','Read on','Find details']},
  ];
  const stops = new Set('an and as are build by called create design desktop for from if in iris make mobile name named of on or original that the to ui visual web website with'.split(' '));
  function terms(text) { return (String(text || '').toLowerCase().match(/[a-z0-9]+/g) || []).filter(word => word.length > 2 && !stops.has(word)).map(w => w.replace(/s$/, '')); }
  function match(note, references) {
    const tags = new Set(terms(note));
    const overlap = text => [...new Set(terms(text))].filter(word => tags.has(word)).length;
    const used = new Set(), families = new Set();
    return roles.map(role => {
      let rows = references.filter(ref => !used.has(ref.id) && ref.traits &&
        (role === 'palette' ? validHex(ref.traits.accent) : role === 'structure'
          ? Number.isFinite(ref.traits.structure) : Number.isFinite(ref.traits.detail)));
      const local = rows.filter(ref => ref.id.startsWith('local:'));
      const varied = rows.filter(ref => !families.has(ref.family));
      if (local.length) rows = local;
      else if (varied.length) rows = varied;
      rows.sort((a,b) => score(b,role)-score(a,role) || String(a.id).localeCompare(String(b.id)));
      const ref = rows[0];
      if (!ref) throw Error('Original needs three different vault image references.');
      used.add(ref.id); families.add(ref.family);
      return {role, ref};
    });
    function score(ref,role) {
      const trait = role === 'palette' ? ref.traits.chroma : ref.traits[role];
      return 2.5 * overlap(ref.title + ' ' + ref.tags) +
        (Number.isFinite(trait) ? trait : 0) + (ref.family === 'user' ? .4 : 0);
    }
  }
  const cap = (s,n) => String(s || '').replace(/[\u0000-\u001f]+/g,' ').trim().slice(0,n);
  function field(note, key) {
    const q = note.match(new RegExp('\\b(?:' + key + ')\\s*(?:[:=]\\s*)?["“]([^"”]+)["”]', 'i'));
    return q?.[1] || note.match(new RegExp('\\b(?:' + key + ')\\s*[:=]\\s*([^.;\\n]+)', 'i'))?.[1] || '';
  }
  function parse(note) {
    const product = vocabulary.find(item => item.test.test(note));
    const requested = field(note,'called|named|title|name') ||
      note.match(/\b(?:called|named)\s+([^.!,;\n]{1,44}?)(?=\s+(?:with|for)\b|[.!,;\n]|$)/i)?.[1] || '';
    const shortName = !/\b(?:make|create|design|build|for|with|using)\b/i.test(note) && note.split(/\s+/).length <= 4 ? note : '';
    const name = cap(requested || (product.id==='framework' ? product.name : shortName) || product.name, 42);
    const entries = cap(field(note,'sections?'),200).split(/\s*[,|]\s*/).map(s=>cap(s,38)).filter(Boolean).slice(0,4);
    return {...product, name, sectionNames:entries.length ? [...new Set(entries)] : product.sections,
      headline:cap(field(note,'headline') || name,76),
      primary:cap(field(note,'cta|button|primary action') || product.action,29)};
  }
  function rgb(hex) { return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)); }
  function hex(rgb) { return '#' + rgb.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('').toUpperCase(); }
  function mix(a,b,f) { const bb = rgb(b); return hex(rgb(a).map((v,i)=>v*(1-f)+bb[i]*f)); }
  const luma = hex => rgb(hex).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
    .reduce((sum,v,i)=>sum+[.2126,.7152,.0722][i]*v,0);
  const contrast = (a,b) => (Math.max(luma(a),luma(b))+.05)/(Math.min(luma(a),luma(b))+.05);
  function inkOn(color, surface) {
    const target = luma(surface) > .45 ? '#071016' : '#FFFFFF';
    let result = color;
    for(let i=0;contrast(result,surface)<5 && i<18;i++) result=mix(result,target,.13);
    return result;
  }
  const extra = {
    framework: [
      ['Framework Catalog','Find a framework that fits your stack.','Compare agent workflows, model integrations and deployment preferences.','Compare options',['Orchestration','Model support','Deployment'],['Single or multi-agent','Cloud or local models','Hosted or self-hosted']],
      ['Integrations','Check what works with your stack.','Review the boundaries for model providers, tool calling and workflow state.','Review integrations',['Models','Tool calling','Workflow state'],['Provider adapters','Tool interfaces','State and persistence']],
    ],

    sky: [
      ['Observation Guide','Find a target worth following.','Compare horizon, transit and visibility before you head outside.','Choose a target',['Moon','Planets','Deep sky'],['Low horizon','Highest point','Best viewing time']],
      ['Viewing Checklist','Prepare for the next clear night.','A short plan for arriving with the equipment and timing you need.','Review the checklist',['Equipment','Timing','Location'],['Telescope or binoculars','Start time','Meet-up location']],
    ],
    event: [
      ['Programme','Find the sessions you want to see.','Compare sessions and leave enough time between rooms.','See all sessions',['Morning sessions','Afternoon sessions','Closing circle'],['Doors open','Opening session','Discussion']],
      ['Attend','Plan your arrival.','Everything to have ready before you head to the venue.','Review your visit',['Getting there','Accessibility','What to bring'],['Arrival time','Venue entrance','Contact desk']],
    ],
    market: [
      ['Collection','Explore the wider collection.','Compare pieces by their materials, purpose and details.','View collection',['New pieces','By material','Independent makers'],['Choose a category','Compare details','Save a piece']],
      ['Before You Order','Know what to expect before ordering.','Review the decisions that matter once you have chosen a piece.','Review order details',['Availability','Delivery','Returns'],['Selected piece','Delivery area','Return window']],
    ],
    work: [
      ['Workflow','See how work moves through the queue.','Review priorities, pending decisions and the next handoff.','Open the queue',['Priorities','Assignments','Handoffs'],['Queued','Active','Needs review']],
      ['New Entry','Give the next item a clear owner.','Draft the essentials before handing off a new piece of work.','Review your entry',['Entry details','Owner','Definition of done'],['Entry title','Assigned owner','Review criteria']],
    ],
    field: [
      ['In Depth','Get to the useful details.','A closer look at the questions that guide the rest of the project.','Read the details',['Background','Approach','Common questions'],['Read the background','Compare approaches','Ask a question']],
      ['Contact','Start a useful conversation.','Share the question, its context and how someone can reach you.','Review your enquiry',['Your question','Useful context','Reply details'],['Question','Context','Reply address']],
    ],
  };
  function pagesFor(product) {
    return [
      {...product, slot:1, pageLabel:'Overview'},
      ...extra[product.id].map(([pageLabel,headline,sub,primary,sectionNames,items],i)=>({
        ...product,slot:i+2,pageLabel,headline,sub,primary,sectionNames,items
      }))
    ];
  }
  function fit(doc, onlyPage) {
    const measured = Doc.compile(doc);
    for (const screen of doc.screens) {
      if (onlyPage && onlyPage!==screen.pageKey) continue;
      const layers = measured.screens.find(s=>s.id===screen.id).layers;
      screen.h = Math.max(screen.w<700?760:670,Math.ceil(Math.max(...layers.map(l=>l.y+l.h)))+24);
    }
    const board = Screens.checkBoard(Doc.compile(doc));
    for (const screen of board.screens) {
      if (screen.layers.some(l=>l.art || l.x<-.1 || l.y<-.1 || l.x+l.w>screen.width+.1 || l.y+l.h>screen.height+.1)) {
        throw Error('Original layers did not fit the responsive frame. Try shorter text.');
      }
    }
    return board;
  }
  function build(note, references, options={}) {
    if (typeof note !== 'string' || !note.trim() || note.length > 1500) throw Error('Enter a brief of up to 1,500 characters.');
    const plan = parse(note.trim());
    const scope = options.device || 'both';
    const count = options.pageCount ?? 1;
    if(!['both','desktop','mobile'].includes(scope) || !Number.isInteger(count) || count<1 || count>3)
      throw Error('Choose desktop, mobile or both and one to three pages.');
    const pages = pagesFor(plan).slice(0,count);
    const devices = [['Desktop',1200],['Mobile',390]].filter(([label])=>scope==='both'||label.toLowerCase()===scope);
    const picks = match(note, references);
    const [palette, structure, detail] = picks.map(pick => pick.ref.traits);
    const dark = /\b(?:dark mode|dark theme|night theme)\b/i.test(note) || (plan.id === 'sky' && !/\blight mode\b/i.test(note));
    const given = note.match(/#[a-f0-9]{6}\b/i)?.[0];
    const hue = given || palette.accent;
    const bg = mix(dark?'#141B22':'#FAF7EE',hue,dark?.07:.055), ink=dark?'#F2F3EB':'#17231F';
    const muted = inkOn(mix(ink,bg,.35),bg);
    const accent = inkOn(hue, bg), soft=mix(bg,accent,dark?.15:.095), rule=mix(bg,ink,.2);
    const ruled = structure.structure >= .47, decorated=detail.detail >= .42;
    const reference = {mode:'figma-original', device:scope, pageCount:count, roles:picks.map(({role, ref})=>({
      role, id:ref.id, source:cap(ref.title || ref.id,85),
      adaptation:role==='palette' ? (given?'Surface tint from the requested colour':'Dominant hue, adjusted for contrast')
        : role==='structure' ? (ruled?'Ruled index and aligned labels':'Spaced modular cells and generous margins')
        : (decorated?'Repeated marker rhythm':'Single thin rule and minimal markers')
    }))};
    const screens=[], nodes=[];
    for (const p of pages) for (const [device,w] of devices) {
      const pageKey='page-'+p.slot, id=pageKey+'-'+device.toLowerCase();
      const mobile=w<700, pad=mobile?24:56, gap=mobile?16:24, inner=w-2*pad;
      const screen = {id,name:p.pageLabel+' / '+device,w,h:1800,fill:bg,pad,gap,pageKey,pageLabel:p.pageLabel,device};
      screens.push(screen);
      const add = (key,type,parent,props)=>{const uid=id+'-'+key;nodes.push({id:uid,type,name:key.split('-').join(' '),parent,...props});return uid;};
      const text=(key,parent,value,size,weight,color=ink,props={})=>add(key,'text',parent,{text:value,size,weight,color,w:'fill',lh:1.14,...props});
      const shape=(key,parent,color,h,props={})=>add(key,'shape',parent,{w:'fill',h,fill:color,...props});
      const bar=add('masthead','frame',id,{w:'fill',layout:'row',justify:'between',align:'center',gap:12});
      const mark=add('brand','frame',bar,{layout:'row',align:'center',gap:8});
      shape('brand-mark',mark,accent,12,{w:12,r:decorated?6:0});
      text('product-name',mark,p.name,16,700,ink,{w:mobile?216:285});
      if (!mobile) text('brand-index',bar,'PROTOTYPE  /  0'+p.slot,13,600,muted,{w:142,align:'right'});
      else add('navigation','icon',bar,{icon:'menu',size:20,color:ink});
      shape('header-rule',id,rule,1);
      const side = mobile?inner:Math.floor(inner*(ruled?.44:.48));
      const hero=add('hero','frame',id,{w:'fill',layout:mobile?'column':'row',gap:mobile?20:40,align:'start'});
      const intro=add('introduction','frame',hero,{w:mobile?'fill':inner-side-40,gap:mobile?12:18,pad:[mobile?8:40,0,mobile?8:36,0]});
      text('section-counter',intro,'0'+p.slot+' / ' + (p.slot>1?p.pageLabel.toUpperCase():{framework:'AGENT INFRASTRUCTURE',sky:'OBSERVATION',event:'PROGRAMME',market:'COLLECTION',work:'WORKSPACE',field:'FIELD GUIDE'}[p.id]),13,700,accent);
      text('headline',intro,p.headline,mobile?38:67,700);
      text('lead',intro,p.sub,mobile?17:21,400,muted);
      const button=add('primary-action','frame',intro,{w:mobile?'fill':250,layout:'row',align:'center',justify:'between',gap:10,pad:[12,14],fill:ink,r:ruled?5:11});
      text('action-label',button,p.primary,16,700,bg,{w:'fill'});
      add('action-arrow','icon',button,{icon:'arrow-right',size:18,color:bg});
      const graphic=add('editable-figure','frame',hero,{w:side,pad:mobile?16:22,gap:14,fill:soft,r:ruled?5:18,stroke:rule,sw:1});
      const artWidth=side-(mobile?32:44);
      const skyChart=p.id==='sky' && p.slot<3;
      text('figure-kicker',graphic,p.slot===3?'PLANNING CHECKLIST / SAMPLE':skyChart?'FIELD DIAGRAM / ILLUSTRATIVE':'WORKING INDEX / SAMPLE',11,700,accent);
      if(skyChart) {
        const plot=add('horizon-plot','frame',graphic,{w:'fill',h:112,layout:'stack'});
        for(let i=0;i<4;i++)shape('guide-'+i,plot,rule,1,{x:0,y:14+i*26,w:artWidth});
        add('sky-path','line',plot,{x:3,y:12,w:artWidth-6,h:94,stroke:accent,sw:2,
          points:[[0,.92],[.18,.53],[.37,.24],[.52,.09],[.69,.18],[.83,.42],[1,.86]]});
        [0,.52,1].forEach((x,i)=>shape('track-marker-'+i,plot,accent,8,{shape:'ellipse',x:x*(artWidth-8),y:[95,18,89][i],w:8}));
      }
      if(!skyChart) for(const [i,item] of p.items.entries()) {
        const row=add('sample-'+i,'frame',graphic,{w:'fill',layout:'row',align:'center',justify:'between',gap:10});
        text('sample-label-'+i,row,item,16,600,ink,{w:artWidth-80});
        if(p.slot===3) add('checklist-marker-'+i,'shape',row,{w:13,h:13,stroke:accent,sw:1,r:2});
        else shape('diagram-marker-'+i,row,i===1?accent:rule,decorated?12:2,{w:[22,43,29][i],r:decorated?6:0});
        if(ruled)shape('sample-divider-'+i,graphic,rule,1);
      }
      if(skyChart) text('axis-labels',graphic,p.items.join('   /   '),12,600,muted);
      shape('section-rule',id,rule,1);
      text('index-header',id,'INDEX / ' + (p.slot>1?'ON THIS PAGE':p.id==='work'?'WORK QUEUES':'WHAT TO EXPLORE'),13,700,accent);
      const cols=mobile?1:Math.min(p.sectionNames.length,4);
      const index=add('reading-index','frame',id,{w:'fill',layout:cols>1?'grid':'column',cols,gap:mobile?10:16});
      for(const [i,label] of p.sectionNames.entries()) {
        const section=add('section-'+i,'frame',index,{
          w:'fill',layout:mobile?'row':'column',gap:mobile?12:16,pad:mobile?[10,12]:[15,14,23,14],
          fill:ruled?bg:soft,stroke:rule,sw:1,r:ruled?3:10,
        });
        text('index-number-'+i,section,String(i+1).padStart(2,'0'),13,700,accent,{w:30});
        text('index-title-'+i,section,label,mobile?17:24,700,ink,
          {w:'fill'});
      }
      const foot=add('footer','frame',id,{w:'fill',pad:[12,0,6,0]});
      text('footer-label',foot,p.name+' / Interactive design study',13,600,muted);
    }
    const doc = Doc.clean({name:plan.name,screens,nodes,reference});
    return {doc, board:fit(doc), reference};
  }
  function edit(doc, pageKey, request) {
    const changes = String(request || '').trim().match(/^(?:change|set|replace)\s+(?:the\s+)?(headline|cta|button(?: text)?|primary action)\s+(?:to|with)\s+(.+)$/i);
    if(!changes) throw Error('Try “Change headline to…” or “Set CTA to…”. This edit only affects the selected page.');
    const field = changes[1].toLowerCase()==='headline'?'headline':'action-label';
    const value=cap(changes[2].replace(/^["“]([^"”]+)["”]$/, '$1'),field==='headline'?76:29);
    if(!value) throw Error('Enter the new text.');
    const targets=doc.screens.filter(s=>s.pageKey===pageKey);
    if(!targets.length) throw Error('Select an existing page.');
    const result=Doc.apply(doc,targets.map(s=>({op:'set',id:s.id+'-'+field,node:{text:value}})));
    if(result.applied.length!==targets.length) throw Error('The selected page could not be updated.');
    return {doc:result.doc,board:fit(result.doc,pageKey),label:(field==='headline'?'Headline':'CTA')+' updated on '+targets[0].pageLabel};
  }
  return {build, edit, match, contrast};
})();
