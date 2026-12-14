const galleryEntries=[
  {
    "gallery": "asset-childhood",
    "src": "assets/becoming/childhood/01.png",
    "caption": "Childhood interior — spaces for play and exploration."
  },
  {
    "gallery": "asset-childhood",
    "src": "assets/becoming/childhood/02.png",
    "caption": "Building blocks, toys and childhood doodles."
  },
  {
    "gallery": "asset-childhood",
    "src": "assets/becoming/childhood/03.png",
    "caption": "Childhood scene — arrangement of furniture and everyday objects."
  },
  {
    "gallery": "asset-childhood",
    "src": "assets/becoming/02.png",
    "caption": "Han’s childhood doodles placed within the scene."
  },
  {
    "gallery": "asset-childhood",
    "src": "assets/becoming/03.jpg",
    "caption": "Original childhood doodles, drawn by Peiyi Hu for the story."
  },
  {
    "gallery": "asset-teenage",
    "src": "assets/becoming/teenage/01.png",
    "caption": "Teenage room — evening lighting and shared space."
  },
  {
    "gallery": "asset-teenage",
    "src": "assets/becoming/teenage/02.png",
    "caption": "Teenage room — personal objects and a growing sense of individuality."
  },
  {
    "gallery": "asset-teenage",
    "src": "assets/becoming/teenage/03.png",
    "caption": "Furniture and assets within the teenage living environment."
  },
  {
    "gallery": "asset-teenage",
    "src": "assets/becoming/teenage/04.png",
    "caption": "Records and posters within Han’s teenage space."
  },
  {
    "gallery": "asset-adulthood",
    "src": "assets/becoming/adult/01.png",
    "caption": "Adult bedroom — the house model and personal living space."
  },
  {
    "gallery": "asset-adulthood",
    "src": "assets/becoming/adult/02.png",
    "caption": "Adult interior — a view across the shared second floor."
  },
  {
    "gallery": "asset-adulthood",
    "src": "assets/becoming/adult/09.png",
    "caption": "Adult scene — a view from the planted window area."
  },
  {
    "gallery": "asset-adulthood",
    "src": "assets/becoming/adult/03.png",
    "caption": "Kitchen assets and a view towards the terrace."
  },
  {
    "gallery": "asset-adulthood",
    "src": "assets/becoming/adult/04.png",
    "caption": "Dining area — a space for the couple’s daily routines."
  },
  {
    "gallery": "asset-adulthood",
    "src": "assets/becoming/adult/05.png",
    "caption": "Terrace — an extension of the adult living space."
  },
  {
    "gallery": "asset-adulthood",
    "src": "assets/becoming/adult/06.png",
    "caption": "The architect’s workspace — desk and surrounding objects."
  },
  {
    "gallery": "asset-adulthood",
    "src": "assets/becoming/adult/07.png",
    "caption": "Workspace details — books, records and personal objects."
  },
  {
    "gallery": "asset-adulthood",
    "src": "assets/becoming/adult/08.png",
    "caption": "Desk and partition — an alternative view of the adult workspace."
  },
  {
    "gallery": "asset-adulthood",
    "src": "assets/becoming/18.png",
    "caption": "Overhead view of Han’s adulthood scene."
  },
  {
    "gallery": "atmosphere",
    "src": "assets/becoming/01.png",
    "caption": "HDRI studies — early morning, daytime, cloudy, overcast, evening and night."
  },
  {
    "gallery": "lighting",
    "src": "assets/becoming/04.png",
    "caption": "Lighting test 1 — Blender development capture."
  },
  {
    "gallery": "lighting",
    "src": "assets/becoming/05.png",
    "caption": "Lighting test 2 — Blender development capture."
  },
  {
    "gallery": "lighting",
    "src": "assets/becoming/06.png",
    "caption": "Lighting test 3 — Blender development capture."
  },
  {
    "gallery": "lighting",
    "src": "assets/becoming/07.png",
    "caption": "Lighting test 4 — Blender development capture."
  },
  {
    "gallery": "lighting",
    "src": "assets/becoming/08.png",
    "caption": "Lighting test 5 — Blender development capture."
  },
  {
    "gallery": "lighting",
    "src": "assets/becoming/09.png",
    "caption": "Lighting test 6 — Blender development capture."
  }
];

const viewer=document.querySelector('#image-viewer');
for(const {gallery,src,caption} of galleryEntries){
 const host=document.querySelector('[data-gallery="'+gallery+'"]');
 if(!host)continue;
 const image=new Image();image.alt=caption;image.loading='lazy';image.decoding='async';image.src=src;
 const figure=document.createElement('figure'),button=document.createElement('button'),label=document.createElement('figcaption');
 button.type='button';button.setAttribute('aria-label','Enlarge: '+caption);button.append(image);label.textContent=caption;figure.append(button,label);host.append(figure);
 image.addEventListener('error',()=>figure.remove());
 button.addEventListener('click',()=>{viewer.querySelector('img').src=src;viewer.querySelector('img').alt=caption;viewer.querySelector('p').textContent=caption;viewer.showModal();document.body.classList.add('modal-open');});
}
viewer.querySelector('button').addEventListener('click',()=>viewer.close());
viewer.addEventListener('close',()=>document.body.classList.remove('modal-open'));
viewer.addEventListener('click',event=>{if(event.target===viewer){const rect=viewer.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)viewer.close();}});
