/* Tabler Icons
MIT License

Copyright (c) 2020-2026 Paweł Kuna

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
 */
(() => {
'use strict';
const host=document.getElementById('startScreen');
const root=host.attachShadow({mode:'open'});
const template=host.querySelector('template');
root.appendChild(template.content);
template.remove();
let actions;
const homeEnglish={
 "추가 도구": "More tools",
 "테마 선택": "Theme",
 "시작 화면 설정": "Settings",
 "도면을 그리고,": "Draw the plan.",
 "공간을 완성하다.": "Shape the space.",
 "간편한 평면도 작성부터": "From quick floor plans",
 "정밀한 CAD 편집까지.": "to precise CAD editing.",
 "새 도면 만들기": "New drawing",
 "Plan 또는 CAD로 시작하세요": "Start in Plan or CAD",
 "파일 열기": "Open file",
 "프로젝트 · Plan 도면 · DXF": "Project · Plan · DXF",
 "Google Drive에서 열기": "Open from Google Drive",
 "다시 보기": "Replay",
 "하나의 도면, 두 가지 작업 방식.": "One drawing, two ways to work.",
 "같은 좌표에서 CAD와 Plan을 자유롭게 오가세요.": "Switch between CAD and Plan with the same coordinates.",
 "자동 인식은 베타 기능이에요. DXF·PDF·스캔본 모두 누락과 오인식이 있을 수 있어 직접 확인하고 보정해야 해요.": "Recognition is in beta. Check DXF, PDF and scan results for errors and missing details.",
 "완성한 도면을, 필요한 곳으로.": "Take your drawing further.",
 "다른 CAD에서 이어서 편집하고, 문서로 공유하고, 공간 관리로 연결하세요.": "Edit in other CAD apps, share documents or manage your spaces.",
 "내 도면은, 내 손에.": "Your drawings, your choice.",
 "작업에 맞는 저장 위치를 직접 선택하세요.": "Choose where to store your work.",
 "사용은 영원히 무료.": "Free to use, forever.",
 "도면은 내 기기에서 처리하며 개발자가 수집하지 않아요. Google Drive에 저장하면 연결한 계정으로 전송돼요.": "Drawings are processed on your device. The developer does not collect them. Drive saves go to your connected account.",
 "샘플 도면으로 둘러보기": "Explore a sample drawing",
 "이용 및 데이터 안내": "Usage and privacy",
 "이전 항목": "Previous item",
 "다음 항목": "Next item",
 "처음": "Home",
 "도면 제작": "Drawing",
 "도면 활용": "Sharing",
 "저장 및 이용 안내": "Storage and privacy",
 "기능 둘러보기": "Explore features",
 "도면 활용하기": "Explore sharing",
 "처음으로 돌아가기 ↑": "Back to start ↑",
 "닫기": "Close",
 "시작 화면": "Home",
 "시작 화면으로 돌아가기": "Back to home",
 "샘플 층 선택": "Sample floor",
 "가이드 다시 보기": "Restart tour",
 "같은 도면으로 공간 관리까지": "Manage the same floor plan",
 "FM에서 샘플이 열리지 않으면 아래 원본을 가져오세요.": "If the sample does not open in FM, import the file below.",
 "FacilityManager 열기 ↗": "Open FacilityManager ↗",
 "샘플 원본 받기 · PPKG ↓": "Download sample · PPKG ↓",
 "말풍선 닫기": "Dismiss",
 "건너뛰기": "Skip",
 "이전": "Back",
 "다음 →": "Next →",
 "직접 둘러보기": "Explore",
 "공간과 시설을 관리하는 앱 열기": "Manage spaces and facilities",
 "DWG를 DXF로 변환하는 별도 앱 열기": "Convert DWG to DXF in a separate app",
 "플랜 병합": "Merge plans",
 "여러 Plan 도면을 한 프로젝트로 정리해요.": "Organize multiple Plan files in one project.",
 "함께 사용하는 프로그램": "Companion apps",
 "Pieni Academy · 같은 강의동의 세 층을 살펴보세요. 네 단계 안내 후 직접 편집할 수 있어요.": "Pieni Academy · Explore three floors in a four-step tour, then try editing.",
 "같은 도면에서 언제든 도구를 바꿀 수 있어요.": "Switch tools at any time in the same drawing.",
 "공간과 벽, 문을 살펴보세요.": "Explore spaces, walls and doors.",
 "선과 레이어를 살펴보세요.": "Explore lines and layers.",
 "벽과 공간을 그려요.": "Draw walls and spaces.",
 "선과 레이어로 작업해요.": "Work with lines and layers.",
 "1F 현관과 행정실　·　2F 강의실과 연구실　·　3F 대강의실과 라운지": "1F Lobby and office · 2F Classrooms and labs · 3F Auditorium and lounge",
 "프로젝트 받기 · PPRJ ↓": "Get project · PPRJ ↓",
 "FM용 도면 받기 · PPKG ↓": "Get FM file · PPKG ↓",
 "새 프로젝트를 시작합니다.": "Start a new project.",
 "파일을 선택하거나 이곳에 놓아주세요": "Choose a file or drop it here",
 "PPRJ · PPKG · DXF · PDF · 이미지": "PPRJ · PPKG · DXF · PDF · Images",
 "프로젝트와 Plan 도면은 바로 열립니다. DXF는 편집하거나 참조할 수 있고, PDF와 이미지는 참조로 불러옵니다.": "Open projects and Plan files, edit or reference a DXF, or use a PDF or image as a reference.",
 "지원하는 파일 한 개를 선택해 주세요. DWG는 추가 도구에서 먼저 변환해 주세요.": "Choose one supported file. Convert DWG first under More tools.",
 "화면 테마": "Theme",
 "시스템": "System",
 "라이트": "Light",
 "다크": "Dark",
 "블랙": "Black",
 "시작 화면 애니메이션 줄이기": "Reduce motion on the home screen",
 "도면은 브라우저에서 처리해요. Google Drive를 사용하면 선택한 파일과 설정이 연결된 계정으로 전송됩니다.": "Your browser processes your drawing. When using Google Drive, selected files and settings go to the connected account.",
 "외부 앱은 새 탭으로 열려요. 샘플 링크에는 공개 샘플의 이름만 담기며 작업 중인 도면은 보내지 않아요.": "External apps open in a new tab. The sample link sends only its public identifier. Your work stays here.",
 "Google Drive는 Google LLC의 상표입니다. 아이콘 · Tabler Icons (MIT)": "Google Drive is a trademark of Google LLC. Icons · Tabler Icons (MIT)",
 "작업을 완료하지 못했어요": "Could not finish this action",
 "Pieni Academy · 실제 편집기에서 세 층을 둘러보세요. 휴대폰은 보기 전용이며 큰 화면에서 편집할 수 있어요.": "Pieni Academy · Explore three floors. View on a phone or edit on a larger screen.",
 "Pieni Academy  ·  3개 층": "Pieni Academy · 3 floors",
 "PieniPlan  ·  편집기": "PieniPlan · Editor",
 "Plan 전환": "Plan",
 "CAD 전환": "CAD",
 "PieniPlan 편집기를 여는 중…": "Opening PieniPlan…",
 "PieniPlan 실제 편집기": "PieniPlan editor",
 "Pieni Academy · 세 층의 도면과 공간을 불러오는 중…": "Loading three floors of Pieni Academy…",
 "시작 화면으로 돌아갈까요?": "Return to the home screen?",
 "저장하지 않은 변경 사항은 사라져요. 보관하려면 편집기로 돌아가 파일 메뉴에서 저장하세요.": "Unsaved changes will be lost. Use the File menu to save a copy first.",
 "계속 편집하기": "Keep editing",
 "저장하지 않고 돌아가기": "Discard and return",
 "세 층으로 지은 Pieni Academy": "Three floors of Pieni Academy",
 "위쪽에서 층과 모드를 바꿔 보세요. 휴대폰 폭에서는 도면을 살펴보고, 넓은 화면에서 편집할 수 있어요.": "Change floors and modes above. View on a phone or edit on a larger screen.",
 "휠로 확대하고 선이나 호를 선택해 보세요. 속성에서 길이와 레이어를 확인할 수 있어요.": "Zoom with the wheel and select a line or arc. Check its length and layer in Properties.",
 "휠로 확대하고 방이나 문을 눌러 보세요. 속성에서 공간 면적이나 문이 열리는 방향을 확인할 수 있어요.": "Zoom and select a room or door. Check its area or opening direction in Properties.",
 "같은 도면, 두 가지 도구": "One drawing, two toolsets",
 "Plan에서는 벽과 공간을, CAD에서는 선과 레이어를 다뤄요. 두 모드의 객체는 따로 편집돼요.": "Edit walls and spaces in Plan, lines and layers in CAD. Each mode has its own objects.",
 "층마다 다른 공간을 살펴보세요": "Explore each floor",
 "위쪽 층 선택에서 2층 연구실과 3층 대강의실로 이동할 수 있어요.": "Choose a floor above to visit the labs on 2F and auditorium on 3F.",
 "작업 범위에서 1F, 2F, 3F를 골라 보세요. Plan으로 바꾸면 연결된 층이 열려요.": "Choose 1F, 2F or 3F in the work area. Switch to Plan to see the linked floor.",
 "구획에서 2F와 3F를 눌러 보세요. 연구실과 대강의실의 벽 배치가 달라요.": "Select 2F and 3F in the sidebar to compare the labs and auditorium.",
 "편집한 도면을 이어 쓰려면": "Keep your changes",
 "PPRJ에는 CAD와 Plan이 함께 저장돼요. FacilityManager에서 쓸 때는 PPKG로 내보낸 뒤 FM에서 열어 주세요.": "Save CAD and Plan together as PPRJ. Export a PPKG to open your edited drawing in FacilityManager.",
 "FM용 샘플 원본 받기 · PPKG ↓": "Download original · PPKG ↓",
 "직접 그리기": "Draw",
 "빈 도면에서 시작": "Start from scratch",
 "기준점을 찍고 벽의 길이를 입력해 평면도를 만드세요.": "Pick a point and enter wall lengths to build a plan.",
 "DXF 도면": "DXF",
 "기존 CAD 활용": "Existing CAD",
 "기존 레이어와 선을 불러와 필요한 구간을 편집하세요.": "Import layers and edit the parts you need.",
 "PDF 도면": "PDF",
 "벡터 · 스캔 PDF": "Vector or scan",
 "도면의 기준 길이를 맞추고 작업할 영역을 지정하세요.": "Set a reference length and choose a drawing area.",
 "이미지 · 스캔": "Image or scan",
 "종이 도면 활용": "Paper plans",
 "기울기와 축척을 확인하세요. 흐리거나 겹친 선은 특히 놓치기 쉬워요.": "Check rotation and scale. Faint or overlapping lines may be missed.",
 "CAD 정밀 편집": "CAD tools",
 "스냅 · 치수 · 레이어": "Snaps and dimensions",
 "끝점과 교차점에 맞춰 선을 그리고 치수를 기입하세요.": "Snap to endpoints and intersections, draw and dimension precisely.",
 "Plan 편집": "Plan tools",
 "벽 · 문 · 창문": "Walls and openings",
 "벽에 문을 배치하고 열리는 방향과 공간의 면적을 확인하세요.": "Place doors on walls and check swing directions and floor areas.",
 "자동 인식 · 베타": "Recognition · Beta",
 "후보 검토와 보정": "Review and correct",
 "원본과 후보를 비교하고 주황색으로 표시된 누락 구간을 보완하세요.": "Compare candidates with the original drawing and fill gaps.",
 "공간·층 관리": "Floors",
 "층별 정렬과 이력": "Alignment and history",
 "층별 기준점을 맞추고 변경 도면과 공간을 날짜별로 관리하세요.": "Align floor reference points and track revisions by date.",
 "CAD 호환": "CAD exchange",
 "DXF 교환": "DXF exchange",
 "브라우저에서 시작하는 2D CAD": "2D CAD in your browser",
 "설치 없이 DXF를 편집하고 다른 CAD로 내보내세요. 프로그램별 양방향 호환성은 검증 중이에요. DWG는 추가 도구의 DWG2DXF에서 먼저 변환하세요.": "Edit DXF files and exchange them with other CAD tools. Round trips are still being tested. Convert DWG first with DWG2DXF under More tools.",
 "문서 및 출력": "Print and export",
 "PDF · SVG": "PDF · SVG",
 "도면을 문서로 공유하세요": "Share a document",
 "출력 범위를 정해 PDF로 인쇄하거나 확대해도 선이 선명한 SVG로 내보내세요.": "Select an area and print to PDF or export a scalable SVG.",
 "저장과 이어하기": "Save and resume",
 "PPRJ · Google Drive": "PPRJ · Google Drive",
 "작업하던 지점에서 다시": "Pick up where you left off",
 "CAD와 Plan을 하나의 프로젝트로 저장하세요. 중요한 도면은 작업본과 별도로 PPRJ 파일로 보관하세요.": "Keep CAD and Plan in one project. Save a separate PPRJ copy of important drawings.",
 "FacilityManager": "FacilityManager",
 "PPKG 연동": "PPKG exchange",
 "도면에서 공간 관리로": "From plans to facilities",
 "기준점과 높이를 맞춘 뒤 PPKG로 전달하세요. FacilityManager에서 각 층을 입체로 조회하고 공간과 시설을 관리할 수 있어요.": "Set reference points and heights, then export a PPKG. View floors in 3D and manage your spaces in FacilityManager.",
 "브라우저": "Browser",
 "현재 기기에서 이어서 작업": "Resume on this device",
 "브라우저 작업본은 사이트 데이터를 지우면 사라질 수 있어요. 중요한 작업은 파일로 보관하세요.": "Clearing site data may remove browser copies. Save important drawings to a file.",
 "로컬 파일": "Local file",
 "내가 선택한 위치에 저장": "Save where you want",
 "PPRJ로 저장하면 CAD와 Plan, 도면 이력을 한 프로젝트로 다시 열 수 있어요.": "PPRJ keeps CAD, Plan and drawing history together.",
 "Google Drive": "Google Drive",
 "내 Google 계정으로 저장": "Use your own account",
 "Drive를 선택했을 때만 연결한 계정으로 저장해요. 브라우저 저장과 Drive 동기화 상태를 따로 확인하세요.": "Save to your connected account when you choose Drive. Check browser and sync status separately.",
 "도면 교환": "Exchange",
 "필요한 형식으로 전달": "Choose a format",
 "편집에는 DXF, 인쇄에는 PDF, 공간과 건축 정보 전달에는 PPKG를 사용하세요.": "Use DXF for editing, PDF for print and PPKG for architectural data."
};
// Localize only the fixed copy inside the start screen. Never translate a file or drawing name.
const sourceText=new WeakMap();
function localize(start){
 const en=document.documentElement.lang==='en';
 const skip='svg,option,select,#continueWorkBtn,#openError,[role="alert"]';
 function localizeNode(node){
  if(node.nodeType===3){
   if(!node.parentElement||node.parentElement.closest(skip))return;
   const key=sourceText.get(node)||node.data.trim();
   if(!Object.hasOwn(homeEnglish,key))return;
   sourceText.set(node,key);
   const next=en?homeEnglish[key]:key;
   if(node.data.trim()!==next)node.data=node.data.replace(node.data.trim(),next);
  }else if(node.nodeType===1){
   for(const attr of ['title','aria-label']){
    const a=node.getAttributeNode(attr);
    if(!a)continue;
    const key=sourceText.get(a)||a.value;
    if(Object.hasOwn(homeEnglish,key)){sourceText.set(a,key);a.value=en?homeEnglish[key]:key}
   }
  }
 }
 localizeNode(start);
 if(start.nodeType===3||start.closest?.(skip))return;
 const walk=document.createTreeWalker(start,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT,{acceptNode:n=>n.matches?.(skip)?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});
 while(walk.nextNode())localizeNode(walk.currentNode);
}
new MutationObserver(changes=>{
 if(document.documentElement.lang!=='en')return;
 for(const c of changes)for(const n of c.addedNodes)localize(n);
}).observe(root,{childList:true,subtree:true});
new MutationObserver(()=>{localize(root);fitArt()}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
localize(root);



const $=id=>root.getElementById(id), paths={
monitor:'M3 4h18v13H3z M12 17v4m-5 0h10',
gear:'M10 2h4l.7 2.5 2.2 1.3 2.6-.5 2 3.5-1.9 2v2.4l1.9 2-2 3.5-2.6-.5-2.2 1.3L14 22h-4l-.7-2.5-2.2-1.3-2.6.5-2-3.5 1.9-2v-2.4l-1.9-2 2-3.5 2.6.5 2.2-1.3z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
plus:'M12 3v18M3 12h18',folder:'M2 6q0-2 2-2h5l3 3h8q2 0 2 2v9q0 2-2 2H4q-2 0-2-2z',arrow:'M3 12h17m-7-7 7 7-7 7',down:'M6 9l6 6 6-6',replay:'M3 4v6h6M3 10a9 9 0 1 1 1 7',close:'M5 5l14 14M5 19 19 5'};
const icon=k=>'<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[k]+'"/></svg>';
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const path=(d,c='var(--ink)',w=1.4,extra='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" ${extra}/>`;
const rect=(x,y,w,h,f,s='none',l=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" stroke="${s}" stroke-width="${l}"/>`;
const label=(x,y,t,size=15,c='var(--line)')=>`<text x="${x}" y="${y}" fill="${c}" font-family="Segoe UI,Malgun Gothic,sans-serif" font-size="${size}" text-anchor="middle" font-weight="600" letter-spacing="0">${t}</text>`;
const group=(transform,content,more='')=>`<g transform="${transform}" ${more}>${content}</g>`;
const axes=[0,250,500,750,900], lower=[0,225,450,600,750,900];
const geometry='M0 375V0H900V375H555M495 375H0M250 0V152M500 0V152M750 0V152M0 152H199M237 152H449M487 152H699M737 152H750M0 222H174M212 222H399M437 222H699M737 222H849M887 222H900M225 222V375M450 222V375M600 222V375M750 222V375';
const wall=path(geometry,'var(--ink)',8)+path(geometry,'var(--paper)',3.6);
const cols=(xs,ys,cad)=>ys.map(y=>xs.map(x=>rect(x-7.5,y-7.5,15,15,'var(--paper)',cad?'var(--line)':'var(--ink)',cad?1:3.3)).join('')).join('');
const windows=cad=>{
 const one=(x,y,r=0,w=58)=>group(`translate(${x} ${y}) rotate(${r})`,rect(0,-4,w,8,'var(--paper)',cad?'var(--ink)':'var(--glass)',1.6)+path(`M0 0H${w}M4 -4v8M${w-4} -4v8M${w/2} -4v8`,cad?'var(--ink)':'var(--glass)',1.5));
 return seq(3,j=>seq(3,i=>one(21+250*j+76*i,0)))+one(781,0,0,86)+seq(2,j=>seq(3,i=>one(16+j*225+68*i,375,0,54)))+one(628,375,0,94)+one(778,375,0,94)+[36,91,257,312].map(y=>one(0,y,90,39)+one(900,y,90,39)).join('')
};
const leaf=(x,y,sy,w=38,sx=1)=>group(`translate(${x} ${y}) scale(${sx} ${sy})`,path(`M0 -4v8M${w} -4V${w}h-2V0`,'var(--ink)',1.7)+path(`M0 0A${w} ${w} 0 0 0 ${w} ${w}`,'var(--ink)',1.05));
const doors=[199,449,699].map(x=>leaf(x,152,-1)).join('')+[174,399,699,849].map(x=>leaf(x,222,1)).join('')+leaf(525,375,-1,30,-1)+leaf(525,375,-1,30,1);
const stairs=path('M750 152H900M750 53H900M822 53V152H828V53M495 379v34h60v-34','var(--ink)',2)+seq(10,i=>path('M750 '+(53+i*10)+'h72m6 0h72','var(--ink)',1))+seq(5,i=>path('M495 '+(380+i*6.5)+'h60','var(--ink)',1))+path('M786 141V65m-5 8 5-8 5 8M864 65V141m-5-8 5 8 5-8','var(--ink)',1.5);
const dim=(x,y,w,t,r=0)=>group(`translate(${x} ${y}) rotate(${r})`,path(`M0 0H${w}M0 -9V34M${w} -9V34M6 -3 0 0 6 3M${w-6} -3l6 3-6 3`,'var(--line)',1.1)+label(w/2,-9,t));
const dims=dim(0,-47,900,'36,000')+dim(-43,375,375,'15,000',-90)+group('translate(450 444)',path('M0 0H150M0 9V-10M150 9V-10M6 -3 0 0 6 3M144 -3l6 3-6 3','var(--line)',1.1)+label(75,19,'6,000'))+path('M450 382V445M600 382V445','var(--line)',1);
const guides=axes.map(x=>path(`M${x} -37v450`,'var(--line)',1,'stroke-dasharray="17 5 3 5"')).join('')+[0,152,222,375].map(y=>path(`M-32 ${y}h964`,'var(--line)',1,'stroke-dasharray="17 5 3 5"')).join('');
const raw=path(geometry,'var(--ink)',7)+path(geometry,'var(--paper)',3.5)+doors+stairs+windows(true)+cols(axes,[0,152],true)+cols(lower,[222,375],true);
const cadArt=group('',guides,'opacity=".48"')+raw;
const base=rect(0,0,900,375,'var(--floor)')+rect(0,152,900,70,'var(--track)')+rect(450,222,150,153,'var(--track)');
const structure=wall+cols(axes,[0,152],false)+cols(lower,[222,375],false);
const details=windows(false)+doors+stairs;
const pin=(x,y)=>group(`translate(${x} ${y})`,'<ellipse cy="3" rx="9" ry="3" fill="#1761ef" opacity=".36"/><path d="M0 0C-4 -7-15 -19-15 -28a15 15 0 0 1 30 0C15 -19 4 -7 0 0Z" stroke="white" stroke-width="1.6" fill="#337afa"/><circle cy="-28" r="6" fill="white"/>');
const focus=rect(4,226,217,145,'var(--select)','var(--accent)',1.5), marker=pin(112,316);
const full=base+focus+structure+details;
const icons={"building":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\">\n  <path d=\"M3 21l18 0\" />\n  <path d=\"M9 8l1 0\" />\n  <path d=\"M9 12l1 0\" />\n  <path d=\"M9 16l1 0\" />\n  <path d=\"M14 8l1 0\" />\n  <path d=\"M14 12l1 0\" />\n  <path d=\"M14 16l1 0\" />\n  <path d=\"M5 21v-16a2 2 0 0 1 2 -2h10a2 2 0 0 1 2 2v16\" />\n</svg>\n","door":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\">\n  <path d=\"M14 12v.01\" />\n  <path d=\"M3 21h18\" />\n  <path d=\"M6 21v-16a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v16\" />\n</svg>\n","folder":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z\"/></svg>\n","vector":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\">\n  <path d=\"M3 4a1 1 0 0 1 1 -1h2a1 1 0 0 1 1 1v2a1 1 0 0 1 -1 1h-2a1 1 0 0 1 -1 -1l0 -2\" />\n  <path d=\"M17 4a1 1 0 0 1 1 -1h2a1 1 0 0 1 1 1v2a1 1 0 0 1 -1 1h-2a1 1 0 0 1 -1 -1l0 -2\" />\n  <path d=\"M17 18a1 1 0 0 1 1 -1h2a1 1 0 0 1 1 1v2a1 1 0 0 1 -1 1h-2a1 1 0 0 1 -1 -1l0 -2\" />\n  <path d=\"M3 18a1 1 0 0 1 1 -1h2a1 1 0 0 1 1 1v2a1 1 0 0 1 -1 1h-2a1 1 0 0 1 -1 -1l0 -2\" />\n  <path d=\"M5 7l0 10\" />\n  <path d=\"M19 7l0 10\" />\n  <path d=\"M7 5l10 0\" />\n  <path d=\"M7 19l10 0\" />\n</svg>\n","eye":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\">\n  <path d=\"M10 12a2 2 0 1 0 4 0a2 2 0 0 0 -4 0\" />\n  <path d=\"M21 12c-2.4 4 -5.4 6 -9 6c-3.6 0 -6.6 -2 -9 -6c2.4 -4 5.4 -6 9 -6c3.6 0 6.6 2 9 6\" />\n</svg>\n","crop":"<svg\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M8 5v10a1 1 0 0 0 1 1h10\" />\n  <path d=\"M5 8h10a1 1 0 0 1 1 1v10\" />\n</svg>\n","ruler":"<svg\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M5 4h14a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-7a1 1 0 0 0 -1 1v7a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-14a1 1 0 0 1 1 -1\" />\n  <path d=\"M4 8l2 0\" />\n  <path d=\"M4 12l3 0\" />\n  <path d=\"M4 16l2 0\" />\n  <path d=\"M8 4l0 2\" />\n  <path d=\"M12 4l0 3\" />\n  <path d=\"M16 4l0 2\" />\n</svg>\n","layers":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\">\n  <path d=\"M8 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -8\" />\n  <path d=\"M16 16v2a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2v-8a2 2 0 0 1 2 -2h2\" />\n</svg>\n","printer":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2\"/><path d=\"M6 14h12v7H6zM18 12h.01\"/></svg>","pencil":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\">\n  <path d=\"M4 20h4l10.5 -10.5a2.828 2.828 0 1 0 -4 -4l-10.5 10.5v4\" />\n  <path d=\"M13.5 6.5l4 4\" />\n</svg>\n","file":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z\"/><path d=\"M14 2v6h6\"/></svg>","book":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 19.5A2.5 2.5 0 0 1 6.5 17H20\"/><path d=\"M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z\"/></svg>\n","file-export":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\">\n  <path d=\"M14 3v4a1 1 0 0 0 1 1h4\" />\n  <path d=\"M11.5 21h-4.5a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v5m-5 6h7m-3 -3l3 3l-3 3\" />\n</svg>\n","pointer":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\">\n  <path d=\"M7.904 17.563a1.2 1.2 0 0 0 2.228 .308l2.09 -3.093l4.907 4.907a1.067 1.067 0 0 0 1.509 0l1.047 -1.047a1.067 1.067 0 0 0 0 -1.509l-4.907 -4.907l3.113 -2.09a1.2 1.2 0 0 0 -.309 -2.228l-13.582 -3.904l3.904 13.563\" />\n</svg>\n","wall":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\">\n  <path d=\"M4 6a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2l0 -12\" />\n  <path d=\"M4 8h16\" />\n  <path d=\"M20 12h-16\" />\n  <path d=\"M4 16h16\" />\n  <path d=\"M9 4v4\" />\n  <path d=\"M14 8v4\" />\n  <path d=\"M8 12v4\" />\n  <path d=\"M16 12v4\" />\n  <path d=\"M11 16v4\" />\n</svg>\n","line":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\">\n  <path d=\"M4 18a2 2 0 1 0 4 0a2 2 0 1 0 -4 0\" />\n  <path d=\"M16 6a2 2 0 1 0 4 0a2 2 0 1 0 -4 0\" />\n  <path d=\"M7.5 16.5l9 -9\" />\n</svg>\n","flip-horizontal":"<svg\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M12 3l0 18\" />\n  <path d=\"M16 7l0 10l5 0l-5 -10\" />\n  <path d=\"M8 7l0 10l-5 0l5 -10\" />\n</svg>\n","undo":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\">\n  <path d=\"M9 14l-4 -4l4 -4\" />\n  <path d=\"M5 10h11a4 4 0 1 1 0 8h-1\" />\n</svg>\n","redo":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\">\n  <path d=\"M15 14l4 -4l-4 -4\" />\n  <path d=\"M19 10h-11a4 4 0 1 0 0 8h1\" />\n</svg>\n","file-import":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\">\n  <path d=\"M14 3v4a1 1 0 0 0 1 1h4\" />\n  <path d=\"M5 13v-8a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2h-5.5m-9.5 -2h7m-3 -3l3 3l-3 3\" />\n</svg>\n"};
const all=q=>Array.from(root.querySelectorAll(q)),ui=k=>icons[k]||icon(k);
all('[data-icon]').forEach(e=>e.outerHTML=e.tagName==='I'?ui(e.dataset.icon):e.outerHTML.replace('></button>','>'+ui(e.dataset.icon)+'</button>'));
const fmURL='https://bak2ya.github.io/fm/',dwgURL='https://bak2ya.github.io/DWGtoDXF/';
const safe=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const fx=matchMedia('(prefers-reduced-motion: reduce)'),light=matchMedia('(prefers-color-scheme: light)');
let still=fx.matches;
const appImg=(k)=>'<img alt="" src="'+(k==='fm'?'assets/facility-manager-32.png':k==='drive'?'assets/google-drive-official-128.png':'assets/dwg2dxf-192.png')+'">';
const remote=(k,cls='external')=>'<a class="'+cls+'" href="'+(k==='fm'?fmURL:dwgURL)+'" target="_blank" rel="noopener noreferrer">'+appImg(k)+'<span><strong>'+(k==='fm'?'FacilityManager':'DWG2DXF')+' ↗</strong><small>'+(k==='fm'?'공간과 시설을 관리하는 앱 열기':'DWG를 DXF로 변환하는 별도 앱 열기')+'</small></span></a>';
const plans=[
 [[0,250,500,750],[0,225,450,600,750,900],['행정실','강의실 101','강의실 102','강의실 103','상담실','현관 로비','회의실','화장실']],
 [[0,250,500,750],[0,225,450,750,900],['강의실 201','강의실 202','컴퓨터실','연구실 A','연구실 B','실습실','화장실']],
 [[0,500,750],[0,450,600,750,900],['대강의실','세미나실','다목적실','라운지','회의실','화장실']]
];
function rooms(f){
 let [top,bot,names]=plans[f],list=[];
 for(const [row,xx] of [top,bot].entries())xx.slice(1).forEach((end,i)=>{
 let x=xx[i],w=end-x,y=row?222:0,h=row?153:152;
 list.push({x,y,w,h,title:names[list.length],edge:row?222:152,dir:row?1:-1,door:end-51});
 });return list;
}
function floorGeom(f,flips={},cad=false){
 let g='M0 375V0H900V375'+(f?'H0':'H555M495 375H0')+'M750 0V152',swings='';
 rooms(f).forEach((r,i)=>{
 if(r.x)g+='M'+r.x+' '+r.y+'v'+r.h;
 if(!f&&r.x===450&&r.y)return;
 let right=r.x+r.w,rev=flips[i],d=rev?r.x+13:r.door;
 g+='M'+r.x+' '+r.edge+'H'+d+'M'+(d+38)+' '+r.edge+'H'+right;
 swings+=leaf(rev?d+38:d,r.edge,r.dir,38,rev?-1:1)
 });
 if(!f)swings+=leaf(525,375,-1,30,-1)+leaf(525,375,-1,30,1);
 const walls=path(g,'var(--ink)',cad?6:8)+path(g,'var(--paper)',cad?3:3.6)+cols(axes,[0,152],cad)+cols(lower,[222,375],cad);
 const stair=f?stairs.replace('M495 379v34h60v-34','').replace(/<path d="M495 3(?:80|86|93|99)[^"]*"[^>]*>|<path d="M495 406[^"]*"[^>]*>/g,''):stairs;
 const trim=windows(cad)+swings+stair;
 return {walls,trim,g,art:(cad?group('',guides,'opacity=".55"'):base)+walls+trim+(cad?dims:'')};
}
const main=floorGeom(0),dwg=floorGeom(0,{},true).art;
const floorName=['로비·행정실','강의실·연구실','대강의실·라운지'];
function mini(f,mode='Plan'){return '<svg class="map" viewBox="-66 -85 1000 570" aria-hidden="true">'+floorGeom(f,{},mode==='CAD').art+'</svg>'}
const iso=(f,level,solid)=>{const a=floorGeom(f),matrix='matrix(.74 -.172 .46 .34 6 '+level+')';
 return '<g class="tier" style="--rise:'+f*115+'px">'+group(matrix,rect(0,0,900,375,solid?'#ddd4c3':'var(--paper)','var(--line)',2)+a.art)+(solid?seq(28,i=>group('matrix(.74 -.172 .46 .34 6 '+(level-1-i)+')',path(a.g,i===27?'#fff7e9':'#b6aa96',8)+(i>5&&i<23?windows(false):''))):'')+label(-25,level+38,(f+1)+'F',24)+'</g>'};
const stack=solid=>seq(3,i=>iso(i,350-i*117,solid));
const art0=base+focus+main.walls+main.trim+marker+dims;
const sheet=rect(-35,-53,964,514,'#faf8f3')+rect(-15,-34,924,478,'none','#444')+group('',main.walls+main.trim+label(450,435,'PIENI ACADEMY     /     1F     /     1 : 100',13),'style="--ink:#24272c;--paper:white;--line:#4b555f;--glass:#335480"');
const examples=[main.walls+windows(false),dwg,sheet,group('rotate(-3 450 190)',sheet,'opacity=".76"'),dwg+rect(237,139,26,26,'none','var(--accent)',4),group('translate(43 -370) scale(2.18)',base+focus+main.walls+main.trim+label(111,302,'강의실 103',13)+label(111,323,'50.3 m²',10)),group('',dwg,'opacity=".35"')+path(main.g,'var(--accent)',7)+main.trim+rect(495,47,10,66,'var(--paper)')+path('M500 47V113','#f59837',6,'stroke-dasharray="8 6"')+label(541,88,'확인',19,'#f59837'),stack(false),dwg,sheet,main.art+label(450,466,'Pieni Academy   /   .pprj',25),stack(true)];

const features=[
['pencil','직접 그리기','빈 도면에서 시작','기준점을 찍고 벽의 길이를 입력해 평면도를 만드세요.'],
['vector','DXF 도면','기존 CAD 활용','기존 레이어와 선을 불러와 필요한 구간을 편집하세요.'],
['file','PDF 도면','벡터 · 스캔 PDF','도면의 기준 길이를 맞추고 작업할 영역을 지정하세요.'],
['crop','이미지 · 스캔','종이 도면 활용','기울기와 축척을 확인하세요. 흐리거나 겹친 선은 특히 놓치기 쉬워요.'],
['ruler','CAD 정밀 편집','스냅 · 치수 · 레이어','끝점과 교차점에 맞춰 선을 그리고 치수를 기입하세요.'],
['door','Plan 편집','벽 · 문 · 창문','벽에 문을 배치하고 열리는 방향과 공간의 면적을 확인하세요.'],
['eye','자동 인식 · 베타','후보 검토와 보정','원본과 후보를 비교하고 주황색으로 표시된 누락 구간을 보완하세요.'],
['layers','공간·층 관리','층별 정렬과 이력','층별 기준점을 맞추고 변경 도면과 공간을 날짜별로 관리하세요.'],
['vector','CAD 호환','DXF 교환','브라우저에서 시작하는 2D CAD','설치 없이 DXF를 편집하고 다른 CAD로 내보내세요. 프로그램별 양방향 호환성은 검증 중이에요. DWG는 추가 도구의 DWG2DXF에서 먼저 변환하세요.'],
['printer','문서 및 출력','PDF · SVG','도면을 문서로 공유하세요','출력 범위를 정해 PDF로 인쇄하거나 확대해도 선이 선명한 SVG로 내보내세요.'],
['folder','저장과 이어하기','PPRJ · Google Drive','작업하던 지점에서 다시','CAD와 Plan을 하나의 프로젝트로 저장하세요. 중요한 도면은 작업본과 별도로 PPRJ 파일로 보관하세요.'],
['fm','FacilityManager','PPKG 연동','도면에서 공간 관리로','기준점과 높이를 맞춘 뒤 PPKG로 전달하세요. FacilityManager에서 각 층을 입체로 조회하고 공간과 시설을 관리할 수 있어요.'],
['monitor','브라우저','','현재 기기에서 이어서 작업','브라우저 작업본은 사이트 데이터를 지우면 사라질 수 있어요. 중요한 작업은 파일로 보관하세요.'],
['folder','로컬 파일','','내가 선택한 위치에 저장','PPRJ로 저장하면 CAD와 Plan, 도면 이력을 한 프로젝트로 다시 열 수 있어요.'],
['drive','Google Drive','','내 Google 계정으로 저장','Drive를 선택했을 때만 연결한 계정으로 저장해요. 브라우저 저장과 Drive 동기화 상태를 따로 확인하세요.'],
['file-export','도면 교환','','필요한 형식으로 전달','편집에는 DXF, 인쇄에는 PDF, 공간과 건축 정보 전달에는 PPKG를 사용하세요.']
];
const sections=all('#landing > section'),ranges=[[-1,-1],[0,7],[8,11],[12,15]];
const sceneNames=['처음','도면 제작','도면 활용','저장 및 이용 안내'];
let page=0,idx=-1,moving=false,transition=0,studio=false,landingReturn=0,keep=0;
const a=$('art'),vis=$('visual'),modal=$('modal'),clamp=x=>Math.min(1,Math.max(0,x));
const btn=(cmd,txt,cls='btn')=>'<button class="'+cls+'" data-do="'+cmd+'">'+txt+'</button>';
const modeBtn=(name,active,cmd)=>'<button data-do="'+cmd+'" aria-pressed="'+active+'">'+name+'</button>';
$('dots').innerHTML=sceneNames.map((t,i)=>'<button aria-label="'+t+'" title="'+t+'" data-page="'+i+'"></button>').join('');
features.forEach(([k,title,desc],i)=>{
 const node=document.createElement('button');node.className='pick';node.dataset.n=i;
 node.innerHTML=((k==='drive'||k==='fm')?appImg(k):ui(k))+'<span>'+title+(desc?'<small>'+desc+'</small>':'')+'</span>';
 node.onclick=()=>{if(!moving)pick(i)};
 $(i<4?'left':i<8?'right':i<12?'uses':'stores').append(node)
});
function plate(id){
 vis.innerHTML=id===-1?art0:id<12?'<defs><clipPath id="edgeclip"><rect x="-66" y="-85" width="1000" height="570"/></clipPath></defs><g clip-path="url(#edgeclip)">'+examples[id]+'</g>':'';
 if(!still&&id>=0){
 vis.animate([{opacity:.15},{opacity:1}],{duration:300});
 vis.querySelectorAll('.tier').forEach((g,i)=>g.animate([{translate:'0 '+(i*108)+'px'},{translate:'0 0'}],{duration:750,easing:'ease-out'}))
 }
}
function replay(){
 if(still){plate(-1);return}
 vis.innerHTML=[dwg,base+main.walls,main.trim,focus+leaf(174,222,1)+marker,dims].map(v=>'<g>'+v+'</g>').join('');
 [...vis.children].forEach((el,i)=>el.animate([{opacity:i?0:1},{opacity:i?1:0}],{duration:780,delay:[1100,820,1500,2240,1000][i],fill:'both'}))
}
function pick(i,paint=true){
 idx=i;const item=features[i];const lo=ranges[page][0],hi=ranges[page][1];
 $('pager').hidden=!page;$('nav').classList.toggle('startnav',!page);
 $('pos').textContent=(idx-lo+1)+' / '+(hi-lo+1);
 $('next').disabled=i===15;
 $('more').innerHTML=['기능 둘러보기','도면 활용하기','저장 및 이용 안내','처음으로 돌아가기'][page]+' '+(page===3?'↑':ui('down'));
 all('#dots button').forEach((el,n)=>el.classList.toggle('on',n===page));
 all('.pick').forEach((b,n)=>b.setAttribute('aria-pressed',n===i));
 $('tools').classList.toggle('call',i===8&&!still);
 if(page===1)$('note').innerHTML='<b>'+item[1]+'</b>　'+item[3];
 if(page===2)$('detail').innerHTML='<b>'+item[2]+'</b><h3>'+item[3]+'</h3><p>'+item[4]+'</p>'+(i===8?remote('dwg'):i===11?remote('fm'):'');
 if(page===3)$('storeInfo').innerHTML='<h3>'+item[3]+'</h3><p class="bodycopy">'+item[4]+'</p>';
 if(paint){plate(i);fitArt()}
}
function target(){
 const el=sections[page].querySelector('.holder'),root=$('landing').getBoundingClientRect();
 if(!el)return [root.width*.5,root.height*.25,0];
 const r=el.getBoundingClientRect(),w=Math.min(r.width,r.height*(page?1.68:1.35));
 return [r.left+r.width/2-root.left,r.top+r.height*(page?.5:.47)-root.top,w]
}
function place([x,y,w]){
 a.style.left=x+'px';a.style.top=y+'px';a.style.width=Math.max(0,w)+'px';a.hidden=w<1
}
function wires(){
 if(page!==1)return;
 const r=$('flow').getBoundingClientRect(),mid=a.getBoundingClientRect();
 $('wires').innerHTML=all('#flow .pick').map((el,i)=>{
 const b=el.getBoundingClientRect(),x=(i<4?b.right:b.left)-r.left,y=b.top+b.height/2-r.top,ex=(i<4?mid.left:mid.right)-r.left,ey=mid.top+(.26+.15*(i%4))*mid.height-r.top,m=(x+ex)/2;
 return path('M'+x+' '+y+'C'+m+' '+y+' '+m+' '+ey+' '+ex+' '+ey,i===idx?'var(--accent)':'var(--edge)',1.35,i===idx?'stroke-dasharray="5 5"':'')
 }).join('')
}
function fitArt(){if(!studio&&!moving){place(target());wires()}}
function move(to,i=ranges[to][0],instant=false){
 if(to===page&&!moving){pick(i);return}
 const from=page,source=sections[from],dest=sections[to],start=target(),n=++transition;
 moving=true;page=to;
 sections.forEach((s,k)=>{s.hidden=k!==from&&k!==to;s.inert=true;s.style.opacity=k===from?'1':'0'});
 pick(i,false);
 const end=target(),ms=instant||still?0:(from===0&&to===1?1850:960),begin=performance.now();
 let changed=false;
 function draw(now){
 if(n!==transition)return;
 const p=ms?clamp((now-begin)/ms):1,q=p*p*(3-2*p);
 source.style.opacity=clamp(1-p*4);dest.style.opacity=clamp(p*4-3);
 if(!changed&&p>=(from===0?.76:.54)){changed=true;plate(i)}
 const current=start.map((v,k)=>v+(end[k]-v)*q);
 if(!from&&to===1)current[2]*=1+.15*Math.sin(Math.PI*q);
 place(current);
 if(p<1)requestAnimationFrame(draw);
 else{
 sections.forEach((s,k)=>{s.hidden=k!==to;s.inert=k!==to;s.style.opacity='1'});
 moving=false;fitArt();if(!to)plate(-1)
 }}
 draw(begin)
}
function step(d){
 if(moving||studio||modal.open)return;
 if(!page){if(d>0)move(1);return}
 const [l,h]=ranges[page];
 if(idx+d<l)move(page-1,ranges[page-1][1]);else if(idx+d>h){if(page<3)move(page+1)}else pick(idx+d)
}
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
$('more').onclick=()=>move((page+1)%4);
all('[data-page]').forEach(b=>b.onclick=()=>move(+b.dataset.page));
let stamp=0,total=0,latch=false;
$('landing').addEventListener('wheel',e=>{
 if(e.ctrlKey||!e.deltaY||modal.open)return;e.preventDefault();
 const dy=e.deltaY*(e.deltaMode?30:1),now=performance.now();
 if(now-stamp>145||dy*total<0){total=0;latch=false}
 stamp=now;if(moving||latch)return;total+=dy;if(Math.abs(total)>20){step(Math.sign(total));latch=true}
},{passive:false});
let finger=null;
$('landing').addEventListener('touchstart',e=>{finger=e.touches.length===1&&!moving&&(!window.visualViewport||visualViewport.scale<=1.01)?e.touches[0]:null},{passive:true});
$('landing').addEventListener('touchcancel',()=>finger=null);
$('landing').addEventListener('touchend',e=>{
 if(!finger)return;let t=e.changedTouches[0],d=finger.clientY-t.clientY;
 if(Math.abs(d)>35&&Math.abs(d)>Math.abs(t.clientX-finger.clientX)*1.15){e.preventDefault();step(Math.sign(d))}
 finger=null
},{passive:false});

function show(t,content,wide=false){
 modal.classList.toggle('toolMenu',t==='추가 도구');$('title').textContent=t;modal.classList.toggle('wide',wide);$('body').innerHTML=content;
 if(!modal.open)modal.showModal();modal.scrollTop=0;$('close').focus({preventScroll:true})
}
$('close').onclick=()=>modal.close();
function card(cmd,k,title,copy){
 return btn(cmd,ui(k)+'<span><strong>'+title+'</strong><small>'+copy+'</small></span>'+ui('arrow'),'card')
}
function chooser(sample){
 show(sample?'샘플 도면으로 둘러보기':'새 도면 만들기',
 '<p>'+(sample?'Pieni Academy · 같은 강의동의 세 층을 살펴보세요. 네 단계 안내 후 직접 편집할 수 있어요.':'같은 도면에서 언제든 도구를 바꿀 수 있어요.')+'</p><div class="pair">'+['Plan','CAD'].map(m=>btn((sample?'sample':'new')+m,mini(0,m)+'<span><strong>'+m+' Mode →</strong><small>'+(sample?(m==='Plan'?'공간과 벽, 문을 살펴보세요.':'선과 레이어를 살펴보세요.'):(m==='Plan'?'벽과 공간을 그려요.':'선과 레이어로 작업해요.'))+'</small></span>','choice')).join('')+'</div>'+
 '<small>'+(sample?'1F 현관과 행정실　·　2F 강의실과 연구실　·　3F 대강의실과 라운지</small><div class="demoDownloads"><a href="samples/pieni-academy-v1.pprj" download="Pieni Academy.pprj">프로젝트 받기 · PPRJ ↓</a><a href="samples/pieni-academy-v1.ppkg" download="Pieni Academy.ppkg">FM용 도면 받기 · PPKG ↓</a></div><small>':'새 프로젝트를 시작합니다.')+'</small>',true)
}
function toolsMenu(){
 show('추가 도구',card('merge','layers','플랜 병합','여러 Plan 도면을 한 프로젝트로 정리해요.')+'<small>함께 사용하는 프로그램</small>'+remote('dwg','card')+remote('fm','card'))
}

function openMenu(){
 const formats='.pprj,.ppkg,.dxf,.pdf,.png,.jpg,.jpeg,.webp,.bmp,.gif,.svg';
 show('파일 열기','<label class="drop" id="drop"><input style="position:absolute;width:1px;height:1px;opacity:0" type="file" id="upload" accept="'+formats+'">'+ui('file-import')+'<strong>파일을 선택하거나 이곳에 놓아주세요</strong><small>PPRJ · PPKG · DXF · PDF · 이미지</small></label><p id="openError" class="error" role="alert" hidden></p><small>프로젝트와 Plan 도면은 바로 열립니다. DXF는 편집하거나 참조할 수 있고, PDF와 이미지는 참조로 불러옵니다.</small>'+btn('drive',appImg('drive')+'Google Drive에서 열기'));
 const files=list=>{
   const file=list?.[0];
   if(!file)return;
   if(list.length!==1||!formats.split(',').some(ext=>file.name.toLowerCase().endsWith(ext))){
     $('openError').hidden=false;
     $('openError').textContent='지원하는 파일 한 개를 선택해 주세요. DWG는 추가 도구에서 먼저 변환해 주세요.';
     return
   }
   modal.close();
   actions.open(file);
 };
 $('upload').onchange=e=>{files(e.target.files);e.target.value=''};
 $('drop').ondragover=()=>$('drop').classList.add('over');
 $('drop').ondragleave=()=>$('drop').classList.remove('over');
 $('drop').ondrop=e=>{$('drop').classList.remove('over');files(e.dataTransfer.files)};
}
for(const event of ['dragenter','dragover','dragleave','drop']){
 root.addEventListener(event,e=>{
   if(modal.open||studio||e.target.closest?.('#drop')){e.stopPropagation();e.preventDefault()}
 });
}
function syncTheme(){
 const mode=document.documentElement.dataset.theme;
 host.dataset.homeTheme=mode||(light.matches?'light':'dark');
 const accent=document.documentElement.style.getPropertyValue('--accent');
 for(const key of ['--custom','--day'])host.style.setProperty(key,accent);
}
function themeMenu(){
 const theme=document.documentElement.dataset.theme||'system';
 show('화면 테마','<div class="seg">'+['system','light','dark','black'].map((t,i)=>modeBtn(['시스템','라이트','다크','블랙'][i],theme===t,'tone'+t)).join('')+'</div><label class="row"><input id="motion" type="checkbox" '+(still?'checked':'')+'>시작 화면 애니메이션 줄이기</label>');
 $('motion').onchange=e=>{still=e.target.checked;if(!page)plate(-1)};
}
function act(c){
 if(c.startsWith('tone')){actions.theme(c.slice(4));syncTheme();themeMenu();return}
 if(['samplePlan','sampleCAD'].includes(c)){enter(c==='sampleCAD'?'CAD':'Plan');return}
 switch(c){
 case 'sample':chooser(true);break;
 case 'make':chooser(false);break;
 case 'newPlan':case 'newCAD':modal.close();return actions.create(c==='newCAD'?'cad':'plan');
 case 'tools':toolsMenu();break;
 case 'drive':modal.close();return actions.drive();
 case 'merge':modal.close();actions.merge();break;
 case 'open':openMenu();break;
 case 'theme':themeMenu();break;
 case 'prefs':modal.close();actions.settings();break;
 case 'privacy':show('이용 및 데이터 안내','<p>도면은 브라우저에서 처리해요. Google Drive를 사용하면 선택한 파일과 설정이 연결된 계정으로 전송됩니다.</p><p>외부 앱은 새 탭으로 열려요. 샘플 링크에는 공개 샘플의 이름만 담기며 작업 중인 도면은 보내지 않아요.</p><small>Google Drive는 Google LLC의 상표입니다. 아이콘 · Tabler Icons (MIT)</small>');break;
 case 'replay':replay();break;
 case 'cancel':modal.close();break;
 case 'exit':leave();break;
 }
}
root.addEventListener('click',async e=>{
 const b=e.target.closest('[data-do]');
 if(!b||!actions)return;
 try{await act(b.dataset.do)}
 catch(err){show('작업을 완료하지 못했어요','<p role="alert">'+safe(err?.message||err)+'</p>')}
});
host.connectHome=api=>{
 actions=api;
 syncTheme();
 new MutationObserver(syncTheme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','style']});
 light.addEventListener('change',syncTheme);
 fx.addEventListener('change',e=>{still=e.matches;if(!page)plate(-1)});
 new ResizeObserver(()=>{if(!host.hidden)fitArt()}).observe($('landing'));
 root.querySelector('link').addEventListener('load',fitArt);
 new MutationObserver(()=>{
   if(host.hidden){if(modal.open)modal.close();return}
   move(0,-1,true);fitArt()
 }).observe(host,{attributes:true,attributeFilter:['hidden']});
 if(location.hash==='#sample'){move(3,12,true);chooser(true)}
};


'use strict';
let frame,editor,guideIndex=-1,run=0,seen=false,observer,fitPending,sampleMode=false,lastView6='',focus6;
const mobile6=matchMedia('(max-width:920px), (max-height:570px)'),bubble=$('bubble');
const choose6=chooser;
chooser=function(sample){
 choose6(sample);
 if(sample&&matchMedia('(max-width:720px)').matches){
   $('body').querySelector('p').textContent='Pieni Academy · 실제 편집기에서 세 층을 둘러보세요. 휴대폰은 보기 전용이며 큰 화면에서 편집할 수 있어요.';
 }
};
function prepare6(showLevels=false){
 const doc=frame.contentDocument,narrow=mobile6.matches;
 const expand=doc.getElementById('toolbarExpandBtn');
 if(expand&&expand.getAttribute('aria-expanded')===String(narrow))expand.click();
 if(narrow)editor.workspaceChrome.close({persist:false,explicit:true});
 else {
   editor.workspaceChrome.reveal();
   if(showLevels){
     doc.getElementById('primaryInspectorTab')?.click();
     for(const toggle of doc.querySelectorAll('.plan-tree-level > .plan-tree-row > .plan-tree-toggle[aria-expanded=true]'))toggle.click();
   }
 }
}
function queueFit6(){
 clearTimeout(fitPending);
 fitPending=setTimeout(()=>{if(stillAcademy()){fit6();position6()}},260);
}
const nextFrame6=()=>new Promise(resolve=>requestAnimationFrame(resolve));
function downloadFile6(data){return new File([data],'Pieni Academy.pprj',{type:'application/json'})}
function stillAcademy(){
 return sampleMode&&editor?.state.projectId==='pieni-academy-v6'&&editor.state.view==='workspace';
}
function fit6(){
 if(!stillAcademy())return;
 const state=editor.state, f=state.floors.find(f=>f.id===state.activeFloorId);
 const bounds=state.drawingRegions.find(r=>r.id===(state.toolset==='cad'?state.cadWorkRegionId:f?.sourceRegionId));
 if(!bounds)return;
 const doc=frame.contentDocument,box=id=>doc.getElementById(id).getBoundingClientRect();
 const c=box('canvasHost'),panel=box('workspaceInspector'),rail=box('expandedToolRail');
 const left=c.left,right=editor.workspaceChrome.panelVisible()?Math.min(c.right,panel.left):c.right;
 const top=Math.max(c.top,rail.bottom),bottom=c.bottom-48;
 if(right-left<120||bottom-top<80)return;
 const zoom=Math.min((right-left-12)/(bounds.maxx-bounds.minx),(bottom-top-12)/(bounds.maxy-bounds.miny));
 const dx=(c.right-right)/2,dy=(top-c.top+bottom-c.bottom)/2;
 focus6={x:frame.getBoundingClientRect().left+left,y:frame.getBoundingClientRect().top+top,w:right-left,h:bottom-top,zoom};
 Object.assign(state.camera,{cx:(bounds.minx+bounds.maxx)/2+dx/zoom,cy:(bounds.miny+bounds.maxy)/2+dy/zoom,zoom});
 editor.render();
}
function sync6(){
 const active=stillAcademy();
 $('sampleCaption').textContent=active?'Pieni Academy  ·  3개 층':'PieniPlan  ·  편집기';
 $('restart').hidden=!active;
 $('compactControls').hidden=!active||!mobile6.matches;
 if(!active){bubble.hidden=true;if(guideIndex>=0)finish6();return}
 const state=editor.state;
 const view=[state.activeFloorId,state.cadWorkRegionId,state.toolset,frame.contentDocument.getElementById('expandedToolRail').hidden].join('/');
 if(view!==lastView6){lastView6=view;queueFit6()}
 const options=state.floors.map(f=>[f.id,f.name]);
 if(JSON.stringify(options)!==$('selectFloor').dataset.items){
   $('selectFloor').replaceChildren(...options.map(([id,t])=>new Option(t,id)));
   $('selectFloor').dataset.items=JSON.stringify(options);
 }
 $('selectFloor').value=state.activeFloorId;
 $('changeMode').textContent=state.toolset==='cad'?'Plan 전환':'CAD 전환';
}
async function enter(m){
 if(studio)return;
 if(location.protocol==='file:'){show('Pieni Academy','<p>'+ (document.documentElement.lang==='en'?'The interactive tour needs a web server. Download the sample and open it from File.':'가이드 투어는 웹 주소에서 열 수 있어요. 아래 원본을 내려받아 파일 열기로 편집할 수 있어요.')+'</p><div class="demoDownloads"><a download href="samples/pieni-academy-v1.pprj">PPRJ ↓</a><a download href="samples/pieni-academy-v1.ppkg">PPKG ↓</a></div>');return}
 const ticket=++run;
 ++transition;moving=false;studio=true;modal.close();landingReturn=page;keep=idx;
 seen=false;sampleMode=true;guideIndex=-1;editor=null;lastView6='';focus6=null;
 $('landing').hidden=true;$('studio').hidden=false;
 $('loading').hidden=false;$('loading').textContent='PieniPlan 편집기를 여는 중…';
 $('tour').hidden=bubble.hidden=true;
 sync6();
 const app=document.createElement('iframe');frame=app;
 app.title='PieniPlan 실제 편집기';app.dataset.academy='1';app.src='index.html';app.returnToHome=()=>$('returnHome').click();
 let timeout;
 try{
  const loaded=new Promise((resolve,reject)=>{
   app.onload=resolve;
   timeout=setTimeout(()=>reject(Error('편집기 응답 시간 초과')),30000);
  });
  $('viewport').appendChild(app);
  await loaded;if(ticket!==run)return;
  const api=app.academy;
  if(!api?.openProjectFile)throw Error('샘플 편집기 연결 실패');
  editor=api;
  {
   $('loading').textContent='Pieni Academy · 세 층의 도면과 공간을 불러오는 중…';
   const result=await fetch('samples/pieni-academy-v1.pprj');
   if(!result.ok)throw Error('샘플 파일을 읽지 못했습니다.');
   const blob=await result.blob();if(ticket!==run)return;
   api.showWorkspace({historyMode:'replace'});
   if(!await api.openProjectFile(downloadFile6(blob),{skipConfirm:true}))throw Error('PPRJ 유효성 검사 실패');
   if(ticket!==run)return;
   if(m==='CAD')api.switchToolset('cad',{historyMode:'replace'});
   if(!stillAcademy()||api.state.floors.length!==3)throw Error('샘플 층 확인 실패');
   prepare6(true);
  }
  await app.contentDocument.fonts.ready;await nextFrame6();await nextFrame6();
  if(ticket!==run)return;
  sync6();fit6();queueFit6();$('loading').hidden=true;
  const doc=app.contentDocument;
  observer=new MutationObserver(()=>{if(ticket===run){sync6();if(guideIndex>=0)position6()}});
  for(const key of ['appShell','startScreen','primaryList','expandedToolRail'])observer.observe(doc.getElementById(key),{attributes:true,childList:true});
  guide6(0);
 }catch(err){
  if(ticket!==run)return;
  $('loading').textContent=document.documentElement.lang==='en'?'Could not open the sample. Return to the home screen and try again.':'샘플을 열지 못했어요. '+err.message+' · 시작 화면으로 돌아가 다시 시도해 주세요.';
  console.error(err);
 }finally{clearTimeout(timeout)}
}
function leave(){
 ++run;observer?.disconnect();observer=null;clearTimeout(fitPending);
 modal.close();guideIndex=-1;studio=false;frame?.remove();frame=null;editor=null;
 $('studio').hidden=$('tour').hidden=true;$('landing').hidden=false;
 $('previewLine').inert=$('viewport').inert=false;
 move(landingReturn,keep,true);sections.forEach((s,n)=>{s.hidden=n!==page;s.inert=n!==page;s.style.opacity=1});
 fitArt();(page===3?$('sample'):$('more')).focus({preventScroll:true})
}
$('returnHome').onclick=()=>{
 if(editor?.state.dirty)show('시작 화면으로 돌아갈까요?','<p>저장하지 않은 변경 사항은 사라져요. 보관하려면 편집기로 돌아가 파일 메뉴에서 저장하세요.</p>'+btn('cancel','계속 편집하기','btn main')+btn('exit','저장하지 않고 돌아가기'));
 else leave();
};
$('selectFloor').onchange=e=>{
 if(stillAcademy()){editor.setActiveFloor(e.target.value);sync6();fit6()}
};
$('changeMode').onclick=()=>{
 if(stillAcademy()){editor.switchToolset(editor.state.toolset==='plan'?'cad':'plan');sync6();fit6()}
};
function stages6(){
 const small=mobile6.matches,cad=editor.state.toolset==='cad';
 return [
 ['#canvasHost','세 층으로 지은 Pieni Academy',small?'위쪽에서 층과 모드를 바꿔 보세요. 휴대폰 폭에서는 도면을 살펴보고, 넓은 화면에서 편집할 수 있어요.':cad?'휠로 확대하고 선이나 호를 선택해 보세요. 속성에서 길이와 레이어를 확인할 수 있어요.':'휠로 확대하고 방이나 문을 눌러 보세요. 속성에서 공간 면적이나 문이 열리는 방향을 확인할 수 있어요.'],
 [small?'changeMode':'.toolset-switch','같은 도면, 두 가지 도구','Plan에서는 벽과 공간을, CAD에서는 선과 레이어를 다뤄요. 두 모드의 객체는 따로 편집돼요.'],
 [small?'selectFloor':cad?'#cadScopeHost':'#primaryList','층마다 다른 공간을 살펴보세요',small?'위쪽 층 선택에서 2층 연구실과 3층 대강의실로 이동할 수 있어요.':cad?'작업 범위에서 1F, 2F, 3F를 골라 보세요. Plan으로 바꾸면 연결된 층이 열려요.':'구획에서 2F와 3F를 눌러 보세요. 연구실과 대강의실의 벽 배치가 달라요.'],
 ['#fileMenuBtn','편집한 도면을 이어 쓰려면','PPRJ에는 CAD와 Plan이 함께 저장돼요. FacilityManager에서 쓸 때는 PPKG로 내보낸 뒤 FM에서 열어 주세요.']
 ];
}
function target6(key){
 const root=frame.getBoundingClientRect();
 const inner=key.startsWith('.')||key.startsWith('#');
 const get=selector=>frame.contentDocument.querySelector(selector);
 let node=inner?get(key):$(key);
 let b=node?.getBoundingClientRect();
 if(!b?.width||!b.height||root.x+b.left>=innerWidth){
   node=get(guideIndex===2?'#inspectorHandle':'#canvasHost');
   if(!node?.getBoundingClientRect().width)node=get('#canvasHost');
   b=node.getBoundingClientRect();
 }
 const relative=node.ownerDocument!==document;
 let x=b.left+(relative?root.left:0),y=b.top+(relative?root.top:0),w=b.width,h=b.height;
 if(node.id==='canvasHost'&&focus6){
    const v=focus6;
    w=Math.min(v.w-14,36600*v.zoom);h=Math.min(v.h-14,17400*v.zoom);
    x=v.x+(v.w-w)/2;y=v.y+(v.h-h)/2;
    if(!mobile6.matches&&innerHeight-y-h<260)w=Math.min(w,innerWidth-x-318);
    if(mobile6.matches&&innerWidth>640&&innerHeight<570)w=Math.min(w,innerWidth-x-402);
 }else if(node.id==='primaryList'){
   const branch=get('.plan-tree-building');
   h=Math.min(h,branch?.getBoundingClientRect().height||240);
 }
 x=Math.max(4,x-5);y=Math.max(4,y-5);
 return {x,y,w:Math.min(w+10,innerWidth-x-4),h:Math.min(h+10,innerHeight-y-4)};
}
function position6(){
 if(guideIndex<0||!frame)return;
 const hint=$('hint'),hole=$('hole'),r=target6(stages6()[guideIndex][0]);
 hint.style.width=guideIndex===0&&!mobile6.matches?Math.min(360,Math.max(276,Math.floor(innerWidth-r.x-r.w-36)))+'px':'';
 const hw=hint.offsetWidth,hh=hint.offsetHeight,W=innerWidth,H=innerHeight,gap=16;
 const clip=(x,M)=>Math.min(Math.max(x,12),Math.max(M-12,12));
 let x=clip(r.x+(r.w-hw)/2,W-hw),y=r.y+r.h+gap;
 if(y+hh>H-12){
   if(r.x>=hw+gap+12){x=r.x-gap-hw;y=r.y+(r.h-hh)/2}
   else if(W-r.x-r.w>hw+gap+12){x=r.x+r.w+gap;y=r.y+(r.h-hh)/2}
   else if(r.y>hh+gap+12)y=r.y-hh-gap;
   else {y=H-hh-12;r.h=Math.max(1,Math.min(r.h,y-r.y-gap))}
 }
 const local=$('tour').getBoundingClientRect();
 Object.assign(hole.style,{left:r.x-local.x+'px',top:r.y-local.y+'px',width:r.w+'px',height:r.h+'px'});
 Object.assign(hint.style,{left:x-local.x+'px',top:clip(y,H-hh)-local.y+'px'});
}
function guide6(i){
 if(guideIndex<0||i===2){prepare6(i===2);queueFit6()}
 if(i===2&&!mobile6.matches){
   const d=frame.contentDocument;
   const tree=d.getElementById('primaryList');
   if(tree)tree.scrollTop=0;
 }
 guideIndex=i;bubble.hidden=true;
 $('tour').hidden=false;$('previewLine').inert=$('viewport').inert=true;
 const [,title,detail]=stages6()[i];
 $('hintTitle').textContent=title;$('hintText').textContent=detail;
 if(i===3){
   const download=document.createElement('a');
   download.href='samples/pieni-academy-v1.ppkg';download.download='Pieni Academy.ppkg';
   download.textContent='FM용 샘플 원본 받기 · PPKG ↓';
   download.className='download6';
   $('hintText').append(download);
 }
 $('count').textContent='PIENI ACADEMY   ·   '+(i+1)+' / 4';
 $('hint').style.setProperty('--progress',25*(i+1)+'%');
 $('prior').disabled=i===0;$('advance').textContent=i===3?'직접 둘러보기':'다음 →';
 $('tour').setAttribute('aria-describedby','hintText');
 $('hint').setAttribute('aria-live','polite');
 localize($('hint'));position6();$('advance').focus({preventScroll:true})
}
function finish6(){
 guideIndex=-1;$('tour').hidden=true;
 $('previewLine').inert=$('viewport').inert=false;
 if(!seen&&stillAcademy())bubble.hidden=false;
 frame?.contentDocument.getElementById('canvasHost')?.focus({preventScroll:true})
}
$('skip').onclick=finish6;$('advance').onclick=()=>guideIndex===3?finish6():guide6(guideIndex+1);
$('prior').onclick=()=>guide6(guideIndex-1);$('restart').onclick=()=>guide6(0);
$('dismiss').onclick=()=>{seen=true;bubble.hidden=true;frame?.contentDocument.getElementById('canvasHost').focus()};
function homeKeys(e){
 if(host.hidden)return;
 e.stopPropagation();
 if(modal.open||e.isComposing||e.target.tagName==='INPUT'||e.ctrlKey||e.metaKey||e.altKey)return;
 if(guideIndex>=0){
  if(e.key==='Escape')finish6();
  if(!e.repeat&&e.key==='ArrowRight')$('advance').click();
  if(!e.repeat&&e.key==='ArrowLeft')$('prior').click();
  if(e.key==='Tab'){const order=[$('skip'),$('hintText').querySelector('a'),$('prior'),$('advance')].filter(b=>b&&!b.disabled);e.preventDefault();order[(order.indexOf(root.activeElement)+(e.shiftKey?-1:1)+order.length)%order.length].focus()}
  return
 }
 if(studio||e.repeat)return;
 if(['ArrowDown','PageDown','ArrowUp','PageUp','Home','End'].includes(e.key)){
  e.preventDefault();if(e.key==='Home')move(0);else if(e.key==='End')move(3);else step(e.key.endsWith('Down')?1:-1)
 }
}
host.addEventListener('keydown',homeKeys);
window.addEventListener('keydown',e=>{if(e.target===document.body&&!host.hidden&&!modal.open&&!document.querySelector('.dialog-backdrop:not([hidden])'))homeKeys(e)});
addEventListener('resize',()=>{
 fitArt();
 if(host.hidden||!studio||!editor)return;
 sync6();
 if(stillAcademy()){
   if(guideIndex>=0||mobile6.matches!==lastNarrow6)prepare6();
   lastNarrow6=mobile6.matches;
   queueFit6();if(guideIndex>=0)guide6(guideIndex)
 }
});
let lastNarrow6=mobile6.matches;
pick(-1);replay();

})();
