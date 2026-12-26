## v0.119.0 · Build148

- 첫 화면에서 새 도면, 파일 열기, Google Drive, 작업 이어하기를 선택하고 기능과 저장 방식을 살펴볼 수 있습니다.
- Pieni Academy 3개 층을 Plan과 CAD에서 직접 편집하는 네 단계 가이드를 추가했습니다. 샘플 편집본은 별도 파일로 저장할 수 있습니다.
- 추가 도구에서 플랜 병합과 외부 앱을 찾을 수 있습니다. 샘플 안내에서 FacilityManager로 이동하거나 같은 PPKG를 받을 수 있습니다.

## v0.118.0 · Build147

- 같은 건물의 정렬된 층을 단서로 현재 층 이미지의 양쪽 벽선을 다시 확인합니다. 누락 벽과 축 보정은 원본 위에서 선택하고 취소할 수 있습니다.
- 두 회전 호가 선명한 양개문은 연결 벽과 함께 중심을 조정하는 대안을 확인할 수 있습니다.
- 어두운 배경의 사선 외벽과 짧은 꺾임의 접합을 다듬고, 실내에서 끝나는 벽을 따라 공간 경계가 되돌아가는 현상을 수정했습니다.

## v0.117.0 · Build146

- 어두운 배경의 이미지에서 기둥 사이와 평행한 사선 외벽을 더 찾습니다. 한 줄로 보이는 외벽은 두께를 확인하고 선택해 적용할 수 있습니다.
- PDF에서 양개문의 양쪽 문틀과 회전 호를 함께 확인하고, 모서리에서 꺾인 선을 문으로 오인하는 경우를 줄였습니다.
- 강의실의 꺾인 출입구에서 벽 잇기 후보를 보강했습니다. 같은 선상에 있을 수 있는 벽과 정렬한 다른 층의 벽을 원본 위에서 비교할 수 있습니다.

## v0.116.0 · Build145

- 인식 검토창에서 공간을 골라 부족한 벽을 원본 위에 점선으로 확인하고 연결하거나 취소할 수 있습니다.
- 사선 외벽을 따라 반복되는 돌출부를 기둥 후보로 표시합니다. 필요한 단면만 골라 기둥으로 적용하세요.
- 여닫이 양개문과 복도 안쪽에 들어간 문을 구분하고, 설비 기호와 벽이 겹칠 때 중복 벽을 줄였습니다.

## v0.115.0 · Build144

- 스캔 PDF와 이미지에서 문짝·회전 호, 반복된 창틀, 중앙 방향선이 있는 계단 구간을 찾아 벽과 함께 표시합니다.
- 인식 미리보기에서 문·창·계단 후보를 하나씩 확대하고, 잘못 찾은 후보를 제외하거나 복원할 수 있습니다. 문·창 오인식을 제외하면 벽을 이어 둡니다.

## v0.114.0 · Build143

- 스캔 PDF와 이미지에서 여러 방향의 벽면을 함께 분석합니다. 반복되는 기둥 사이의 단선은 두께를 직접 지정해 포함할 수 있습니다.
- 사선 도면의 여닫이문, 창틀과 계단 구간을 후보로 제시합니다. 적용 전에 원본과 결과를 겹쳐 확대하고 이동할 수 있습니다.

## v0.113.0 · Build142

- 여러 쪽짜리 PDF에서 원하는 페이지를 미리 보고 추가하거나 다시 열 수 있습니다.
- 벡터 PDF는 화면에 보이는 직선 경로를 확인합니다. 간이 평면도의 연결된 단선은 사용자가 두께를 지정해 벽으로 만들 수 있습니다.
- 어두운 배경의 이미지, 종이 얼룩, 작은 스캔 기울기와 반복 무늬를 구분합니다. 떨어진 선 묶음은 점선 후보로 검토할 수 있습니다.

## v0.112.0 · Build141

- 도면 영역에서 멀리 떨어진 선이 많아도 마주 보는 벽면을 먼저 찾습니다.
- 문틀과 열린 문짝의 윤곽이 함께 보일 때 문짝 두께가 인접 벽에 더해지는 문제를 줄였습니다.
- 네 개의 회전 호와 문짝, 양쪽 벽이 일치하면 양방향 양개문 하나로 연결합니다.
- 건축 구조 인식 창에서 외곽선과 기호로 의심되는 선을 점선으로 확인하고 직접 포함할 수 있습니다.

## v0.111.0 · Build140

- Plan 구획에서 도면 수정 요청을 열고 출처와 변경점을 확인한 뒤 항목별로 반영하거나 보류할 수 있습니다.
- 층 정렬 · 단면에서 외부 진입 계단을 지정하거나 기존 공간을 계단참으로 연결할 수 있습니다.
- 수정 도면과 필수 참조만 PPKG 사본으로 전달합니다. 계단참 연결이 포함된 파일은 plan.landing.v1 지원 버전에서 열어 주세요.

## v0.110.0 · Build139

- Plan 구획의 층 정렬 및 단면에서 공통 원점과 도면별 정렬, 실제 층 순서와 높이를 지정합니다. 두 대응점의 거리가 달라도 축척은 유지됩니다.
- 계단 구간과 바닥 개구부를 설정하고 단면과 정합성 안내를 확인합니다. 새 설정을 사용한 파일은 plan.spatial.v1 지원 버전에서 열어 주세요.
- CAD 블록이 있는 도면의 날짜별 관리 전환과 이전 공간 식별자 이력이 있는 프로젝트의 교환을 개선했습니다.

# v0.109.0 · Build138

- 미닫이문을 배치하거나 편집할 때 벽의 어느 쪽에 설치할지, 어느 방향으로 열지 따로 지정할 수 있습니다. 별도 배치면을 저장한 파일은 이 기능을 지원하는 버전에서 열어 주세요.
- 층 전체 보기에서 겹치는 공간 이름을 줄이고 창, 기둥, 계단, 개폐 방향 표시를 다듬었습니다.
- 요소 목록에 승강기 샤프트, 경사로, 고정 단상과 난간을 추가했습니다.

# v0.108.0 · Build137

- 다크 테마를 중성 차콜로 바꿨습니다. 밝은 테마와 블랙 테마에서도 선택과 포커스를 더 선명하게 표시합니다.
- 설정의 일반 화면에서 강조색을 선택하거나 시스템 색상으로 돌아갈 수 있습니다. 도면에 저장한 색은 유지됩니다.

# v0.107.0 · Build136

- CAD 영역 지정 후 이름을 바로 입력할 수 있습니다. Enter로 적용하고 Shift+Enter로 다음 영역을 지정합니다.
- 테마에 맞춰 레이어 색상 견본을 표시하며, CAD 도구의 지원 범위와 외부 검증 안내를 정리했습니다.
- 벽에 붙은 기둥의 닫힌 사각 단면과 회전 치수를 인식하고, 기둥 후보를 구분해 검토할 수 있습니다.

# v0.106.0 · Build135

- 파일 메뉴를 작업별로 정리했습니다. 프로젝트 또는 Plan 도면을 독립적으로 열고, 현재 작업에 안전하게 추가할 수 있는 도면은 가져오기에서 처리합니다.
- Plan 도면 (.ppkg)의 내보내기 범위를 전체, 건물, 현재 도면, 선택 도면에서 고릅니다. 선택한 도면에 필요한 이전 버전, 층 정렬 기준 도면과 건축 정보를 함께 보존합니다.
- 새 도면은 층·버전과 건축 또는 일반 레이어로 관리합니다. 기존 도면 데이터는 PPRJ에서 이어서 사용할 수 있습니다.

# v0.105.0 · Build134

Plan 벽 기준선과 기둥 검토, 벽체 표시 및 건축 높이 상속, PPRJ·PPKG·FACMAP 건축 데이터 교환을 추가했습니다.

# v0.104.0 · Build133

- 벽 양면의 연속성, 개구부 양단의 마감선, 문짝의 이동 궤적을 함께 확인해 인식 미리보기를 구성합니다.

## v0.103.0 · Build132

- 블록 정의 교체 시 기존 배치 속성을 보호하고, 중첩 속성의 단위·기준점과 닫힌 스플라인 치수 참조를 처리합니다.

## v0.102.0 · Build131

- CAD 블록 가져오기와 교체 시 도면 자원 및 중첩 정의를 함께 검증하고 실행 취소 단위를 공유합니다.
- 분할된 스플라인의 치수 기준점을 증명 가능한 구간으로 승계합니다.

## v0.101.0 · Build130

- Preserve editable polyline widths when JOIN or EXPLODE cannot retain them.
- Show detached dimension references and offer reassociation in Properties.
- Resolve named block conflicts with explicit keep, independent copy and guarded replacement.

## v0.100.0 · Build129

- Keep the original angle witness through supported straight-edge splits and joins.
- Preserve nested dictionary links in selection exports and block destructive edits through cross-record references.
- Explode a single unweighted arc span into an exact elliptical arc under affine placement. Refuse incomplete native array expansion.

## v0.99.0 · Build128

- Carry associative dimension points and angular rays across supported polyline JOIN operations, including reversed edges and tapered segments.
- Keep hatch boundaries linked when the edited pieces reconstruct the same closed loop.

## v0.98.0 · Build127

- Preserve supported unassociated native dimensions and their saved pictures in block definitions when exchanging drawing units.
- Keep rotated dimension text gaps stable at exact boundaries. Prevent JOIN from absorbing distinct large ellipses.
- Support the maximum validated block depth consistently in preview, editing and explosion.

## v0.97.0 · Build126

- Preserve supported native DXF dimensions and their associations inside block definitions across drawing unit changes.
- Cover linked aligned, rotated, angular, radial, diameter and supported arc length dimensions.

## v0.96.0 · Build125

- Preserve supported DXF complex linetypes, MTEXT columns, HATCH patterns and gradients, and SPLINE geometry across drawing units.
- Preserve supported native dimensions and association records when converting DXF units, including edited linear and arc length associations.
- Retain supported paper sizes and references while converting model geometry.

## v0.95.0 · Build124

- Preserve supported standard R2018 DXF resources and entities on all paper layouts.
- Convert model viewport and named view geometry, model print windows and saved UCS coordinates with drawing units while keeping the supported paper layout sizes and native object references.

## v0.94.0 · Build123

- Preserve supported native DXF blocks, nested inserts and rectangular arrays when changing drawing units.
- Convert native attribute, TEXT and MTEXT coordinates and absolute text sizes while preserving supported formatting and source handles.

## v0.93.0 · Build122

- Add ANGBASE and ANGDIR controls for CAD angles and numeric command input.
- Add an undoable INSUNITS drawing setting, independent of insertion defaults and plot scale.
- Preserve world dimensions when exporting supported native DXF geometry and drawing resources in different units.

## v0.92.0 · Build121

- Add per-drawing AUNITS and AUPREC for CAD command input, properties and angle display.
- Use the same sheet, title block and plot scale for CAD preview and vector PDF.
- Preserve native hatch pattern spacing and phase in rotated plots, including title blocks.

## v0.91.0 · Build120

- Add a CAD model Extents range for Plot and preserve the printable geometry of rotated Display views in vector output.
- Support DXF drawing unit codes consistently and allow drawing-specific LUPREC for coordinate and length display.
- Add managed CAD text faces and restore the current CAD text style from DXF.
- Apply CAD sheet annotation visibility and paper sizes at the selected print scale.

## v0.90.0 · Build119

- Preview exact ellipses and splines in BEDIT, including nested curves with reflected or nonuniform placement.
- Edit an ellipse's major vector, axis ratio and signed arc parameters in the block editor. Invalid inputs remain uncommitted.
- Prevent OOPS from duplicating imported DXF owners that still belong to a block or another object.

## v0.89.0 · Build118

- Keep exact planar spline geometry when exploding nested blocks with nonuniform scale and reflection.
- Keep DXF references and their dictionaries intact when exporting a selection with WBLOCK.
- Protect referenced block members and restore their owned DXF records together with geometry during Undo and Redo.

## v0.88.0 · Build117

- Explode multi-span planar polynomial splines into exact, individually editable curves and export their native DXF spline geometry.
- Preserve original DXF vertex handles on supported polylines through boundary edits and retain imported default and per-vertex widths.
- Protect external DXF references during boundary, polyline vertex, grip and mixed corner edits.

## v0.87.2 · Build116

- Preserve external DXF references in ERASE, JOIN, PEDIT JOIN, OFFSET and EXPLODE, including referenced native polyline vertices.
- Remove an erased object's verified exclusive extension records with its geometry and restore both through Undo, Redo or OOPS.
- Synchronize native DXF group membership with the exported drawing and report ambiguous ownership records that are kept.

## v0.87.1 · Build115 (integration candidate)

- Preserve legacy rays and infinite lines in JOIN, PEDIT and native DXF export.
- Retain DXF extension data on its original owner during JOIN. Explain why JOIN or EXPLODE cannot proceed when an unsupported attachment would lose its owner.
- Keep modeled dimension presentation and association handling available during EXPLODE. Preserve ID allocation and undo/redo history after rejected operations.
- Skip occupied object and topology IDs during EXPLODE and preserve nested block transforms during one-level decomposition.

## v0.87.0 · Build114 (integration candidate)

- Use deferred tangent/perpendicular construction and known-base perpendicular snaps on visible attached DXF geometry.
- Cycle plain-polyline vertex and midpoint grip actions with Ctrl: add/remove vertices and convert between straight and curved segments.
- Keep the selected arc during vertex insertion where other edges intersect, and preserve existing vertex and edge identifiers.

## v0.86.0 · Build113 (integration candidate)

- Keep the current LINE, PLINE or MOVE prompt active after an invalid negative locked distance.
- Honor the configured dynamic-input shortcut from CAD input fields and restore canvas focus.
- Clear detached hot grips on deselection or document change and cancel a draft when an edited owner leaves the selection.
- Snap to the visible portion of attached DXF lines and arcs. Use known-base tangents and arc quadrants in CAD.
- Read and snap to planar POINT entities in attached DXF, including nested block transforms, CAD reference display and CAD sheet output.

## v0.85.0 · Build112 (integration candidate)

- Connect nonlinear dimension text-only/leader grip modes and Home positioning while retaining existing per-owner styles and rotation.
- Import and edit PAT definitions with units, angle, scale, world phase and exact live preview; preserve source boundaries and atomic multi-owner changes.
- Add native/PAT pattern-only grip movement while retaining normal grip/COPY ownership rules.
- Create HATCH regions from closed loops and complete line/arc/ellipse/polyline owner groups with nested islands, shared walls and source-edit regeneration.
- Restore preselected-hole HATCH creation with the nearest enclosing closed outer, exact source links, and invalid-hole rejection.
- Honor explicitly selected boundaries and choose the inner complete region before an unrelated enclosing site. Refuse incomplete, ambiguous and partial-owner associations explicitly.
- Correct standard DXF ellipse boundary angles and clockwise arc/ellipse encoding. Preserve canonical legacy PieniPlan geometry and original RAW while regenerating validated owned native records when needed.
- Preserve existing Plan/UI/settings/storage/recognition and data identifiers. CAD130 remains incomplete; final candidate validation and package reproduction are recorded privately.

## v0.84.0 · Build111 (integration candidate)

- Edit leader-caption and CAD MTEXT line spacing through the existing properties panel, with Undo/Redo and matching Canvas, SVG, PDF and native DXF output.
- Preserve exact native MTEXT spacing during content edits, copies and header changes. Keep original AtLeast spacing and uninterpreted rich source records until explicitly changed.
- Accept typed insertion coordinates in CAD TEXT/MTEXT commands while retaining the existing Plan text behavior.
- Render supported native MTEXT formatting and fractions consistently in the drawing, reference overlays, and sheet output. Preserve source formatting when editing supported text runs.
- Apply one grip displacement to multiple selected objects, set a temporary transform base point, and cancel a grip edit without clearing the selection. Reduce repeated geometry lookups for large selections.
- Join connected lines, arcs, polylines, and supported polynomial splines with a multiple selection. Preserve the fitted source curve and its direction, and resolve local vertex and edge identifier collisions in JOIN and PEDIT.

## v0.83.0 · Build110 (integration candidate)

- Review fragmented, cross-layer and mullioned window frames without discarding original witnesses; add conservative thin two-rail glazing only with full-depth jamb evidence.
- Reuse exact Plan junction topology for room candidates instead of rounding vertices onto a global 14 mm grid. Existing source walls and saved spaces stay unchanged.
- Add opt-in local PDF/image straight-line recognition after explicit two-point real-length calibration, reusing the existing preview/apply/Undo workflow and source guards.
- Preserve source/calibration provenance with explicit plan.recognition.reference.v1 capabilities in PPRJ and PPKG. Prior readers refuse the unsupported capability; source raster/RAW is never embedded in Plan exchange.
- Preserve exact recognition ownership in dated PPKG2 through explicit plan.recognition.review.v1 instead of silently stripping fields from sealed content. Ordinary legacy PPKG1 remains conservative.
- Preserve the explicit floor identity of calibrated reference owners during legacy CAD floor recovery and navigation.
- Extend local tracing to continuous 45/135-degree architectural strokes without resampling the source; merge filled ribbons by their shared witnessed range.
- Raster tracing currently targets long horizontal, vertical and 45/135-degree strokes; OCR, general curved symbols, deskew and independently certified building scale remain incomplete.

## v0.82.0 · Build109 (integration candidate)

- Recognize nested-block door arcs and recover short, shuffled arc fragments with source provenance. Place openings at their centres and preserve physical swing through reflection and rotation.
- Protect unchecked recognition categories, historical drawing versions and existing room UUIDs. Repeated identical recognition reuses object identities, and changed room boundaries require manual split/merge review.
- Reuse common save feedback with a 2.5-second success notice, persistent error details and keyboard/focus handling.


- Recognition preview uses the same opening and hinged-leaf geometry as committed doors, including rotation and reflection.
- Count coincident tread witnesses once and separate regular stair flights from irregular parallel patterns without changing source CAD. Stair patterns remain review candidates.
- Offer framed three-rail window proposals as an opt-in review category using existing window owners, source witnesses and retained wall/identity protection.
- Preserve room boundary adjacency when comparing rings, and expose localized quota/permission/I/O causes through common save feedback; SVG downloads report request only.

- Read PDF first-page display dimensions through the existing local PDF renderer, respecting page boxes, rotation and page units; invalid/cancelled reads do not invent an A4 reference or consume the original buffer.

- Undo/Redo preserves exact room geometry and reviewed metadata from modern snapshots rather than recomputing it; legacy array history retains its compatibility refresh.
- PPRJ and PPKG reopening retain stored room boundaries; only missing boundaries are reconstructed. Load-time wall-junction repair runs only with an actual legacy geometry/floor migration.

## v0.81.0 · Build108

- Plan에서 다른 건물이나 물리층을 선택하면 표시 중인 평면 기하를 화면에 맞춥니다. 같은 층과 그 층의 날짜별 버전 사이에서는 화면 위치와 확대 상태를 유지합니다.
- 도면명 옆에서 브라우저 작업본, PPRJ 파일, 다운로드 요청, Drive 동기화 시각을 확인할 수 있습니다. 저장 알림과 명령 로그는 각 저장 경로의 실제 결과를 사용합니다.
- 로컬 PPRJ 사본의 기본 파일명에 기기 시각을 붙입니다. 저장 대화상자에서 제안 이름을 바꿀 수 있고, 저장 및 동기화 설정에서 시각 추가를 끌 수 있습니다.

## v0.80.0 · Build107 (integration candidate)

- Plan selection Inspector reconciles after native pointerup dispatch; manual tabs, auto-hide/pin and temporary Elements state remain independently owned.
- Remove duplicate permanent legacy dated-start entry; building/floor history still offers explicit legacy conversion.
- Selected-object numeric editors live in Properties; creation inputs and immediate stair actions remain.
- Shared Settings content width, semantic sections, accessible neutral detailed help, sidebar/section icons and six Expanded tool cards with actual action icons, stable preferences and independent disclosure/checkbox controls.
- Official Google Drive group identity and distinct file action icons; connection/document-sync/settings-copy sections preserve service behavior and privacy information.
- Includes the preserved unreleased CAD dimension/leader text, transformation, source-style and exchange work; acceptance details and unverified external cases remain in private build records.

## v0.79.0 · Build106 (integration candidate)

- Reflow contextual controls in usable groups, retaining readable labels, input focus and bounded selectors.
- Show Properties after confirmed editable Plan selection and restore only automatic panel changes, respecting manual tabs and the Elements catalog.
- Resize stairs from corners or edge grips, edit world coordinates and UP/DN text height, and align movement against wall centers and faces.
- Guard the optional stair label-size data with an explicit capability in PPRJ and Plan packages.
- Save local safety copies before syncing Drive-bound drawings; retain offline, authentication and conflict protection.
- Clarify manual personal settings copies, compact Drive lists and Expanded tool group choices.
- Align home cards and add the existing Google Drive workflow through an official Drive logo action.

## v0.78.0 · Build105 (integration candidate)

- Choose visible Expanded CAD tools by group in Settings. Hidden tools remain available through the existing menus and command input.
- Optionally connect Google Drive to save and reopen complete PPRJ projects, keeping local work and separate remote change copies.
- Review and selectively copy toolbar choices, command bindings and theme preferences through private Drive app data.
- Restore angular, radius and diameter dimension text with command-specific Home behavior, preserving independent radial line directions and native exchange metadata.
- Protect retained DXF library handles and regenerate supported dimension pictures when their source blocks are absent.

## v0.77.0 · Build104 (in development)

- Share CAD command menus between Compact and Expanded, with availability labels and concise support details for partial features.
- Keep long CAD menus below the toolbar and above the floating inspector, scrolling their contents so the first command stays visible in short windows.
- Reopen CAD menus at their first command after scrolling or keyboard navigation.
- Synchronize a pending CAD canvas resize before explicit view fitting, preserving the current drawing command and navigation history.
- Connect dimension editing, arrays, layers, blocks and drawing settings to their existing command owners; show unavailable future options as disabled entries.
- Use current personal aliases and key combinations in menu details. Resolve idle CAD aliases consistently and honor removed aliases before opening command dialogs or settings.
- Extend supported dimension text rotation and preserve the earlier CAD geometry, association and editing work.
- Show the first-point snap when placing linear or aligned dimensions, retaining exact typed input and independent source association.

## v0.76.0 · Build103 (2026-11-08)

- Preview PEDIT Join by hover or typed tolerance. Join independent selected chains in one action and restore their selection when undoing the join.
- Edit PEDIT vertex tangents by angle or point with an on-canvas direction marker and a preview of the fitted curve.
- Preview PEDIT vertex break and straighten ranges while stepping through vertices.

## v0.75.0 · Build102 (2026-11-08)

- Restore Compact P-only navigation and Expanded Home/mode controls with consistent keyboard and pointer ownership.
- Organize building/floor drawing history and management menus without changing legacy source identities; preserve explicit application history through capability-guarded exchange.
- Keep the element catalog in a reusable temporary task tab, fit complete vector previews and separate door mechanism from fire performance.
- Add independent stair rotation, progression, UP/DN display and precise candidate snapping, with matching previews, reversible edits and vector output.
- Retain the preceding CAD input/PEDIT stroke, width, signed-arc preview and native linetype-generation work; preserve PPRJ/PPKG readers and protected source data.

## v0.72.0 · Build99 (2026-10-31)

- Expand native angular, linear/aligned and radial dimension source selection, placement, text options and connected dimension workflows.
- Preserve directed arc witnesses and add explicit dimension source repair with atomic history and protected dependent-object handling.
- Share effective dimension text angles across canvas, vector output and DXF; correct native DXF dimension rotation field placement and measured geometry.
- Extend CAD layer wildcard filters, selected-layer group editing and global usage checks including unused nested block definitions.
- Add reviewed PGP command-alias import/export with conflict handling, protected keyboard shortcuts and persistent personal settings.

## v0.70.1 · Build97 (2026-10-28)

## v0.71.0 · Build98 (2026-10-30)

- Expanded dimension style fitting, separate angular units/precision, native continuous/baseline dimension workflows and jogged radial dimensions.
- Added object/layer transparency, current/hatch creation defaults, command-line layer appearance settings and per-sheet plot-transparency control.
- Preserved curved edges when chamfering mixed polylines; added jogged dimension Node acquisition.
- Corrected native dimension Text input so Korean text and suppression spaces survive input, history and drawing exchange.
- Improved shared vector layout and guarded supported native DXF style/override metadata while retaining unsupported originals.


- Restore uniform schematic Plan wall strokes in the canvas and Plan SVG/PDF while retaining physical thickness, openings, junction data and CAD/DXF outlines.
- Keep wall selection and constraint summaries read-only; viewing a wall no longer adds default constraint fields.
- Add action-range Undo/Redo lists to toolbar context menus and keyboard access, using existing history inverses and grouped user actions.
- Complete top/command/right panel expand, collapse and pin controls; preserve independent preferences and the drawing camera.
- Restore the existing logo and mode labels, simplify Compact command status and retain command access on narrow screens.

## v0.70.0 · Build96 (2026-10-28)

- Extend nested 2D block/annotation snaps, deferred constraints and command point bases. Keep dynamic input, typed coordinates and live previews consistent across rotated and reflected planar UCS frames.
- Add planar UCS authoring and native DXF header/table exchange while preserving shared world coordinates and existing Plan geometry. Extend isometric ellipse and elliptic-arc input options without introducing 3D objects.
- Export whole drawings, selected objects and named blocks through WBLOCK in DXF, including base points and source units. Complete save-before-remove transactions and semantic Plan recovery without undoing newer unrelated work.
- Extend multi-owner and multifunction grips for annotations and exact hatch loops. Preserve explicit source ownership, curve controls, source identity and bounded atomic editing.
- Add independent dimension origin/source links, explicit lost-link recovery and grouped reassociation. Support DIMASSOC creation modes, manual text placement/rotation/leader, and partial continuous/baseline associations without claiming native reactor exchange.
- Extend FILLET/CHAMFER with exact supported conic and polynomial spline solutions, infinite line/ray supports and mixed polyline endpoints. Preserve exact geometry and refuse unsupported extension or topology cases without flattening.
- Retain native creation defaults, including session-only POLYSIDES, accepted polygon counts and independent rectangle chamfer/rotation values. Forward Enter to the active constructor rather than restarting it.
- Add DIMORDINATE with captured UCS datum/axis, Text/Mtext/Angle options and independent leader/source editing. Add DIMARC with analytic source length, partial spans, text/leader options and standard ARC_DIMENSION exchange.
- Add optional dimension rounding, zero suppression, decimal separator, symmetric/deviation/limits tolerances, relative text size and alignment. Support alternate-unit formats, independent conversion/precision/rounding and after/below placement; render stacked fractions as actual vector text and bars.
- Read and edit exact planar DXF SOLID/TRACE fills while preserving native corner order, source units, handles and unrelated raw fields. Keep unsupported nonplanar or invalid fills as preserved records.
- Keep schema7, Plan-only PPKG1 and drawing/space identifiers. New semantics require explicit capabilities before older readers load them. Advanced annotation/fit, general rational joins/offsets and external CAD/device verification remain incomplete; DWG authoring and XREF are outside the product scope.

## v0.69.0 · Build95 (2026-10-26)

- Complete PLINE width defaults with PLINEWID, unit-aware input, Halfwidth/taper options and one-command Undo/Redo. Preserve the drawing default through PPRJ and native DXF headers without changing Plan defaults.
- Convert explicitly assigned block units for new INSERT instances, including reflected/nonuniform scale, rotation and repeated insertion. Preserve existing instance matrices and compensate nested definition frames during native DXF unit rebasing.
- Create associative HATCH from connected loose boundaries; retain exact line/arc/ellipse and supported polynomial spline paths. Read and write native HATCH boundary handles and managed reactors, validate bindings and preserve unrelated raw data.
- Restore unchanged HATCH and dimension dependencies with OOPS after ERASE or BLOCK, including delayed frozen-layer updates. Protect later dependent edits and keep recovery transient to the current document.
- Extend native JOIN with source properties, collinear/cocircular gaps, Close and exact polynomial spline concatenation. Keep PEDIT's control-frame join separate and reject implicit loss of explicit spline knots. Add open-polyline endpoint FILLET/CHAMFER closure and preserve corner source styles.
- Extend acquired endpoint tracking to ellipse arcs and polynomial endpoint tangents, draw curved extension guides, and improve exact geometric-center, dimension Node and insertion-point snapping.
- Add transparent 'ZOOM and 'PAN that preserve the active CAD command, point base, selection, snaps and drawing history. Support window/center/extents/preselected-object/previous/relative scale and real-time drag. Refresh the resumed draft at the stationary cursor immediately after view changes or CAD pan release; preserve ordinary ZOOM and Plan Space behavior.
- Keep schema7 and Plan-only PPKG1. Explicit block units and grouped/exact hatch loops declare optional capabilities; older readers reject unsupported semantics. General rational joins/offsets, advanced annotation, nested subentity snapping, macros and external CAD/device validation remain limited.

## v0.68.0 · Build94 (2026-10-26)

- Add optional time-sensitive right-click and overlap candidate selection with keyboard navigation. Extend Object Snap Tracking to acquired polar paths, relative angles and Shift acquisition; store these as personal preferences. Keep a newly reopened OSNAP dialog independent of a previous close event.
- Complete remaining ARC input families and Ctrl pointer previews. Extend polyline vertex menus and PEDIT editing while preserving control-frame and edge identities.
- Edit fitted splines with exact BREAK, TRIM, tangent EXTEND and measured LENGTHEN, including retained command defaults. Export exact planar quadratic/cubic native SPLINE controls and knots; preserve unsupported rational and nonplanar entities as raw data.
- Transfer original hatch line-family patterns through MATCHPROP without copying another entity's boundaries, source records or associations. Keep shared Canvas/SVG/PDF/DXF pattern geometry.
- Add explicit LOGFILEON/OFF session recording and downloadable UTF-8 logs, with visible retention limits and no project history fields.
- End Space gestures on mode changes, document replacement and focus loss. Prevent interrupted Plan gestures from replaying a CAD command while retaining Plan select/pan, CAD repeat and native text spaces.
- Improve legacy and current sliding-door arrow spacing and direction readability. Keep actual panel travel and thickness; omit extended rails for plain sliding doors while retaining pocket/bypass/folding mechanisms.
- Preserve schema7, Plan-only PPKG1 and existing drawing/space identifiers. Exact knot frames and independent hatch definitions declare optional capabilities; older readers reject unsupported semantics before publication. Advanced annotation, general fitted offsets/joins, complex corners and external CAD/device verification remain limited.

## v0.67.0 · Build93 (2026-10-26)

- Extend CAD PLINE with exact two-vertex closure and Angle/Center/Radius/chord-direction routes. Add deferred tangent CIRCLE constraints and polyline subedge TTR. Preserve Plan's existing drawing grammar.
- Extend FILLET/CHAMFER polyline corners, NoTrim, zero distances and intervening-segment handling, with shared preview and commit geometry.
- Add LTSCALE, PLINEGEN, PEDIT Ltypegen and object linetype scales. Share simple model-space patterns and continuous polyline phase across Canvas, SVG, PDF and DXF; retain legacy project display until explicitly changed. Preserve fractional dash phase in vector PDF conversion.
- Add multiple OR rows, nested property/group layer filters, live previews and filter Undo. Extend atomic batch properties to INSERT transforms, dimension overrides, hatch settings and text content/appearance.
- Add searchable session command history, selected/filtered copy and text export through TEXTSCR/COMMANDLOG, with immediate COPYHIST. Keep the existing F2 pane; retain a bounded in-memory history without storing it in projects.
- Display supported original DXF hatch line families, including offsets/dashes, holes and transforms, with the same geometry in vector output and DXF. Keep old project display unchanged; expose an explicit original/basic pattern choice and reject over-dense edits.
- Add independent global layer Freeze/Thaw, basic -LAYER prompts and command-group Undo. Preserve off/lock state and unrelated DXF flags. Defer frozen linked annotation updates until Thaw; keep existing-object edit protection.
- Use mutually exclusive Compact/Expanded tool surfaces, stable group labels and one evenly spaced Fit/Undo/Redo/File/Expand/Settings row with localized shared tooltips. Keep all five fit choices accessible through File → View and the Fit keyboard/context menu.
- Browse doors and components in one temporary inspector catalog with Back/Close/Esc and no new persistent tab. Add versioned CC0 2D furnishing definitions and an original urinal symbol; retain old placed geometry and allow explicit replacement while preserving its footprint.
- Add generic 2D surface sliding, two-track bypass, pocket and paired-guide folding mechanisms with editable panels/stack/side/opening state. Old door symbols remain unchanged until explicitly upgraded. Draw Plan walls at their real thickness with selectable centerlines and unchanged semantic topology/opening ownership.
- Keep schema7, Plan semantics and drawing/space identities. Feature-bearing files advertise optional capabilities for compatible readers. Full native options, original-hatch pattern transfer, advanced linetypes/annotation, viewport layer states and external CAD/device verification remain incomplete.

## v0.66.0 · Build92 (2026-10-25)

- Add configurable Select Similar matching and a real selection prompt, with Previous/Last and polygon selection shared with PEDIT and MATCHPROP.
- Apply MATCHPROP to destinations immediately, choose supported property families in Settings, and undo a sequence of applications together. Preserve text content, hatch boundaries/origins, variable polyline widths and curve topology.
- Edit compatible geometry properties across multiple CAD objects with mixed-value drafts, validation before publication, linked dimension updates and atomic Undo/Redo.
- Add bounded wildcard layer searches and saved property/group filters. Keep selected layers discoverable and preserve groups across layer renames and Undo.
- Preserve Plan workflows, schema7, drawing/space identities and existing project/package exchange. Full native options, advanced filters/properties and external CAD/device verification remain incomplete.

## v0.65.0 · Build91 (2026-10-25)

- Complete planar rectangle Dimensions/Area/Rotation with chamfer, exact fillet corners and polyline widths. Support limiting capsule/circle shapes without flattening curves.
- Extend native CAD PLINE with tangent arcs, Width/Halfwidth, Length and angle/center/direction/radius/second-point routes. Preserve Plan Mode's endpoint/control workflow.
- Complete COPY Single/Multiple/Mode and vector Array/Fit, SCALE pointer/Reference/Copy/Points, one-pair ALIGN and XLINE/RAY construction options. Continue LINE/ARC from the previous path tangent.
- Add absolute or previous-segment polar measurement while retaining absolute additional angles and saved precision preferences.
- Keep remembered CAD construction settings separate from Plan Mode defaults when switching modes.
- Extend LENGTHEN to open line/arc polylines, retaining tapered widths and terminal identity. Add session-local OOPS for the last CAD ERASE without undoing later work.
- Protect layer0, Defpoints, current and used layers; make current-layer changes undoable. Allow new geometry and layer assignment on locked layers while protecting existing locked objects. Add ByBlock common property controls, all standard lineweights and reliable layer-search focus.
- Preserve schema7 and existing conditional capabilities. Native fitted-curve editing, advanced annotation/block/style options, DWG XREF and external CAD/device verification remain incomplete.

## v0.63.0 · Build89 (2026-10-22)

- Add geometric polyline widths, including tapered line/arc segments, PEDIT vertex controls, multiple conversion and Add fuzz joins. Preserve widths through transforms, splits, exchange and vector output.
- Add frame-preserving arc Fit and quadratic/cubic Spline fitting with analytic arcs and polynomial spans. Keep Decurve, control-frame editing and explicit project capabilities; native fitted DXF parity and some curve operations remain limited.
- Extend mixed LINE/ARC/CIRCLE FILLET Trim, CHAMFER Angle/Polyline, planar TRIM/EXTEND Edge/Project/Fence and elliptical-arc LENGTHEN.
- Add text-style rename, clone, purge and defaults, per-object text width/oblique/direction overrides and DIMSTYLE text-style selection. Use the existing bundled font; external font and SHX support remain limited.
- Add exact curved hatch boundaries and holes, document associations, pattern spacing/scale, affine block curve presentation and linked Plan reference paths. Reject unrepresentable explosions and unsupported metadata conversions.
- Correct Controls descriptions for the chosen keyboard scope and hide keyboard copy in mouse settings. Retain the existing Compact workspace and saved preferences.

## v0.62.0 · Build88 (2026-10-21)

- Refine Compact tool surfaces with existing House tokens, scale Build87 icons to 90%, add a filled caret and retain action hit areas.
- Align Settings operations by their right edge, retain natural control widths, present panel preferences as segmented choices and use two mouse scopes. Distinguish unassigned, waiting, valid and invalid shortcuts without replacing saved bindings.
- Add exact native ellipses and elliptical arcs, analytic snapping, grips, transforms and bounded TRIM/EXTEND/BREAK/JOIN. Preserve conic geometry through project and native DXF exchange; add explicit capability gates for older readers.
- Add named document text styles using the bundled Noto Sans KR font, default height, width and oblique angle; connect TEXT/MTEXT, shared SVG/PDF output and STYLE tables. Source fonts remain preserved with explicit display limits.
- Extend circle TTR to line/circle/arc pairs and add bounded mixed-curve FILLET NoTrim. Advanced curve options, PEDIT fitting and DWG XREF remain incomplete. This is a Feature Fill build, not a final interoperability audit.

# v0.60.0 · Build86 — CAD Feature Fill (2026-10-21)

## v0.61.0 · Build87 (2026-10-21)

- Add Fence/WP/CP selection, regular polygons, circle 2P/3P and straight-line TTR, center/angle arcs and rotated rectangles.
- Extend circular TRIM/EXTEND/BREAK/JOIN, curve grips, curved geometric-center and extension snaps, tracking-point release, additional polar angles and dynamic XY input.
- Add LENGTHEN Dynamic/Angle, OFFSET layer/source options and MOVE/COPY displacement; preserve existing command history and Plan behavior.
- Reorganize Settings into General, Controls and commands, Plan and CAD. Preserve existing storage, add scope segments, menu ordering, scoped reset confirmation, page scroll and keyboard focus.
- Center the Compact filename in remaining space, reorder actions, enlarge seamless toolbar icons and distinguish hover/pinned logo menus. Refine shared sliding-door presentation.


- CAD selection now adds by default and removes with Shift; Shift temporarily reverses ORTHO, and ORTHO/Polar are mutually exclusive. Added one-shot OSNAP, running snap settings, tangent/nearest/extension/geometric-center aids, acquired-point tracking, independent grid snap and distance/angle input near the cursor.
- Added multiple hot grips, straight-segment grips, grip modes/copy, LINE Undo/Close/last-point continuation, rectangle dimensions and circle diameter input. Ordinary rectangle vertices can still skew; Plan interaction stays unchanged.
- Added TRIM/EXTEND boundary selection and command Undo, repeating/Through OFFSET, FILLET/CHAMFER previous values, Trim and Multiple options, BREAK first-point override, repeating JOIN/COPY, ROTATE/SCALE Reference/Copy, bounded LENGTHEN and PEDIT workflows.
- CAD defaults now use T/DT, CH/CHA and DLI/DAL consistently. Explicit personal aliases retain priority. Advanced curve/options, browser/OS keys and external CAD interoperability have remaining limits.

## v0.59.3 · Build85 — LINE 연속 입력 및 MIRROR 원본 선택 (2026-10-21)

- CAD LINE에서 포인터를 움직이지 않고 절대·상대 좌표를 계속 입력해도 선분을 이어 그립니다. Enter 종료와 명령 반복을 구분하고, 다음 점 안내도 함께 갱신합니다.
- MIRROR에서 대칭축 두 점 뒤 원본 유지·삭제를 선택합니다. Enter 또는 N/NO는 원본을 유지하고, Y/YES는 원본 위치를 제거합니다. 선택 전에는 미리보기만 표시하며 취소·Undo/Redo를 지원합니다.
- 기존 도면·패널·슬라이딩 도어·프로젝트 저장 형식을 유지합니다.

---

## v0.59.2 · Build84 — 작업 패널 상태 및 슬라이딩 도어 정돈 (2026-10-20)

- 속성·레이어에서 보기와 참조 추가 후 필요한 패널을 열고 조작할 수 있게 했습니다. 명시 호출 직후 포인터가 아직 패널에 들어오지 않았다는 이유로 닫히지 않으며, 일반 객체 선택은 접힌 패널을 열지 않습니다.
- 고정·임시 패널을 같은 위치와 너비로 겹쳐 표시해 핀 전환 시 도면이 움직이는 현상을 수정했습니다. 고정을 해제해도 열린 상태를 유지하고, 표시 상태·열기/닫기 방법·마지막 탭을 개인 설정으로 기억합니다.
- 단일·양개 슬라이딩 도어의 연장 레일과 중복 프레임을 제거하고, 중앙 문짝·짧은 끝선·가까운 작은 화살표로 정돈했습니다. 미리보기와 Plan/CAD·SVG/PDF·DXF에 공통 형상을 사용합니다.
- 기존 객체·프로젝트 스타일·PPRJ/PPKG와 Undo/Redo를 유지합니다.

---

## 문서 정리 — 2026-10-20 (v0.59.1 · Build83 유지)

- 개발 기준과 CAD 조작 조사 자료를 정리했습니다. 앱 기능·문 심볼·저장 형식은 변경하지 않았으며 Version/Build도 유지합니다.

---

## v0.59.1 · Build83 — Plan Space 및 슬라이딩 도어 표현 (2026-10-20)

- Plan에서 Space를 누르면 단축키가 지정되지 않은 시트 관리 명령이 실행되던 오류를 수정했습니다. 짧은 Space의 선택 복귀, Space 드래그의 화면 이동, CAD의 확인·반복 동작과 기존 사용자 별칭·키 조합을 유지합니다. 예약된 Space 키 조합은 설정할 수 없습니다.
- 기존 단일·양개 슬라이딩 도어를 얇은 사각 문짝, 개구부 프레임·레일, 이동 방향 화살표로 표시합니다. 단일 좌우 이동과 양개 중앙 분할을 구분하며, 생성 미리보기·Plan/CAD·SVG/PDF·DXF에 같은 형상을 사용합니다.
- 기존 문 객체의 위치·폭·방향과 프로젝트 스타일, 저장 형식, 선택·편집·Undo/Redo를 유지합니다. 센서·모터 등 새 세부 속성은 추가하지 않았습니다.

## v0.59.0 · Build82 — 작업 패널 동작 설정 및 레이어 포커싱 충돌 수정 (2026-10-19)

- **설정 → 작업공간 → 오른쪽 패널**: 손잡이 열기(마우스 올리기/클릭), 닫기(포인터 이탈 시 자동/손잡이 클릭)를 독립적으로 선택. 기본값은 기존 Hover + 자동 닫기이며 개인 브라우저 설정에 보존.
- 접힌 패널에 있는 레이어 행의 `scrollIntoView()`가 상위 스크롤·패널 화면 상태에 영향을 주는 경로를 제거. 선분 선택은 레이어 선택만 내부에 기록하며, 사용자가 패널을 열었을 때에만 레이어 목록 안에서 해당 행을 찾아 강조한다.
- 오른쪽 임시 패널과 핀 고정의 기존 동작, 닫기 손잡이/접근성 안내 유지. 프로젝트명 영역의 오른쪽 정렬과 수정 상태 표시 점의 인접 관계 정돈.
- PPRJ/PPKG 스키마와 객체·출력·FM 의미는 변경하지 않음. 공개 배포·GitHub Push 없음.
- Chromium 격리 인라인 앱 테스트 20/20, 기존 core 29/29, 구문 검사 통과. 기존 정적 검사 67/68이며, 실패 1건은 전달된 기관 PPRJ의 원본 보관본 SHA 불일치(기능 소스 검사 문제 아님). 실제 Safari/Retina 전체 PPRJ 상호작용은 사용자 실기 필요.

## v0.58.1 · Build81 — 작업 패널 손잡이·핀 개선 (2026-10-19)

- 오른쪽 자동 숨김 손잡이 너비 유지, 세로 길이 약 1.7배 증가. 열 때 패널 왼쪽을 따라 이동하고 `〈/〉` 방향과 툴팁이 바뀝니다.
- 패널 고정 중에는 손잡이를 숨기며 고정 해제 시 다시 표시합니다. 수직 핀 아이콘으로 변경하고 과한 회전을 제거했습니다.
- 자동 펼침 직후 손잡이 클릭이 실수로 닫힘 처리되는 문제를 방지했습니다. PPRJ/PPKG, 도면 편집 로직과 상단 UI는 변경하지 않았습니다.

## v0.58.0 · Build80 — Compact Workspace / Auto-hide Panel (2026-10-19)

- Compact를 로고·도구·파일명·공통 기능이 있는 한 줄 상단으로 통합했습니다. 기존 P 로고의 Hover/클릭/키보드 메뉴로 Home/Plan/CAD를 선택하고, Expanded의 승인된 도구 그룹을 유지합니다.
- CAD Compact의 블록/치수 스타일 독립 노출을 제거하고 주석 메뉴로 연결했습니다. Expanded 진입점과 명령 실행은 유지합니다.
- 오른쪽 패널에 고정/자동 숨김 핀과 작은 가장자리 손잡이를 추가했습니다. 임시 패널은 도면 위에 겹쳐 열리며 입력·포커스·드래그·색상 팝업을 보호합니다. 손잡이는 Hover 뒤의 클릭에서도 유지됩니다.
- 긴 파일명은 슬롯 안에서 말줄임하고 잘린 경우에만 Hover/키보드 포커스로 확인합니다. Reduced Motion에서 이동을 제거합니다. 확장 SVG의 도형 중심을 viewBox 중심에 맞췄습니다.
- UI 배치 상태와 마지막 패널 탭은 개인 브라우저 설정에 보존합니다. 프로젝트 형식과 도면·카메라·선택·진행 중 명령·Undo/Redo는 유지합니다. 기존 720px 이하의 모바일 Viewer 정책도 유지합니다.

## v0.57.0 · Build79 — 최종 통합 후보 (2026-10-19)

- Build78의 기능 묶음을 유지하며 도구 버튼에 포커스가 남은 상태의 기존 기능 키(SNAP/GRID/ORTHO/POLAR) 동작을 보완했습니다. 입력창/IME/설정 창 보호는 유지합니다.
- Build78 내부 후보를 별도 보존하고 최종 Build79 ZIP을 새로 제작했습니다. 통합51/브라우저244/순수122/정적67 검사를 최종 소스로 다시 실행했습니다. 실기/외부 FM 제한은 동일합니다.

## v0.57.0 · Build78 — 조작·명령 통합 / 기둥 성격 / 프로젝트 객체 표현 (2026-10-19)

- 설정→조작 및 명령에서 개인 명령창 별칭·키 조합과 모드별 기존 우클릭 설정을 통합했습니다. 검색, 실행 범위 충돌, 복원, 재실행 유지, 툴팁 반영을 지원합니다. 기본 편집/브라우저 키·입력창·IME와 네이티브 명령 세션은 보호합니다.
- 기존 원·사각형·폴리라인을 Plan에서도 사용하고, 속성→성격: 기둥으로 지정합니다. 여러 직선의 단일 유효 폐곡선은 한 객체로 병합하며 Undo로 원래 객체를 복구합니다. 자기 교차·중복·분기·여러 윤곽·원호/벌지 기둥은 명확히 거부합니다.
- 벽체·일반 문·방화문·방화셔터·창문·기둥의 공통 표현을 프로젝트에서 관리합니다. 기존/신규 객체 모두 반영하고 기존 상속 색상과 개별 선분 속성을 유지합니다. 문 전체 색상과 셔터 고유 기호를 보존합니다.
- PPRJ/PPKG 왕복, SVG/PDF와 전체 DXF를 연결했습니다. 새 기능 파일은 `plan.nature-style.v1` 수신 지원이 필요합니다. 스타일/기둥 패키지 병합과 외부 FM 호환성은 별도 과제이며 전체 패키지 열기는 지원합니다.
- 기둥으로 공간 경계·면적을 자동 수정/차감하지 않습니다. 기존 공간 경계/호스팅/외부 구속에 쓰이는 선은 변환 전 관계 정리가 필요합니다. 기둥 전용 도구, 유리문 분류, 실 이름 추천/운영 관리 기능은 추가하지 않았습니다.
- 신규 통합50, 브라우저 총243, 순수/계약122 및 정적67 통과. 실제 OS IME·DPI·외부 CAD/FM·실물 인쇄는 실기 필요입니다. 기존 빌드 보존, 로컬 산출물만 제작했습니다.

## v0.56.0 · Build77 — 계단 피드백·작업 범위 유지·선택형 확장 도구 (2026-10-19)

- 계단 칸 수 입력을 도구 옵션 갱신 경로로 이동해 반복 생성과 렌더링 오류 수정. 시작점·대각 기준선·길이/각도·실제 계단 형상 미리보기와 단계 안내 제공. 빈 화면 안내가 그리기를 가리지 않도록 수정.
- CAD/Plan 왕복만으로 명시적으로 선택한 도면영역을 교체하지 않음. Plan이 연결되지 않은 영역은 빈 상태로 안내하며 다른 층의 객체를 표시·선택·편집하지 않음. 사용자의 층 선택은 기존 경로로 유지.
- 기존 간결한 도구 모음과 개별 메뉴를 유지하면서 역할별 도구를 펼치는 선택형 UI 추가. 같은 도구 실행 경로 사용, 마지막 펼침 상태는 이 브라우저에 저장.
- 작은 편집 창에서 텍스트만 있는 Plan/CAD 모드 버튼의 이름이 사라지던 기존 CSS를 보완. 720px 이하의 기존 모바일 보기 전용 정책은 유지.
- PPRJ schema7 / PPKG1 유지. 사용자 지정 단축키와 독립 기둥은 설계·후속 과제이며 이 빌드에 구현된 기능으로 표시하지 않음.
- Windows 브라우저 통합·실도면 사본·기존 편집/출력 회귀 검사와 제한은 비공개 개발 검증 기록 참조. 조건부 개발 후보이며 RC·외부 CAD·실제 OS IME 전체 검증 완료를 뜻하지 않음.

## v0.55.0 · Build 76 — Plan door/stair editing and property capsule (2026-10-16)

- Angled straight stairs, configurable treads and ascent reversal using existing stair module.
- Independent double-leaf split drag handle; original door movement handle retained.
- Reusable Plan selection property capsule, fire-door attribute editing, coordinated sliding glyphs in Canvas/DXF/SVG.
- Command history chevron SVG. Existing right-click customizations unchanged.

## v0.54.0 · Build75 — DXF 앱 간 전달 수신부 (2026-10-14)

- 같은 Origin의 IndexedDB와 URL ID로 DXF Handoff v1 수신. 사용자에게 CAD 편집 / 참조 추가 선택을 제공하고 실제 가져오기 성공 시에만 정리.
- ID·형식·크기·만료 검증 및 실패/취소 보존. PieniPlan 수신부 범위이며 DWG2DXF 송신부와 두 앱 실제 E2E 완료를 의미하지 않음.

## v0.53.0 · Build74 — 선택 영역 렌더링/파일 UX 개선 (2026-10-14)

- CAD 도면 영역 지정 중 선택 내부를 Canvas snapshot에서 다시 그리는 경로 제거; even-odd 외부 마스크 방식으로 변경해 화면 타일링/미세 축소 복사 위험 차단.
- 시작 화면 .pprj / .ppkg 파일 성격 설명·Hover 툴팁, 시작화면·파일 메뉴 글자 위계 보완.
- DXF 드롭 시 편집 가능한 CAD 열기 또는 참조 등록 명시 선택; PDF·이미지는 참조 분기, PPRJ/PPKG는 기존 열기 흐름. 취소 시 상태 무변경.
- Build73의 공통 구조·오프라인 AI 연계 및 인식 편집 보호, schema7 보존. **CONDITIONAL 후보**로 Astra 전체 감사 완료 아님.

## v0.52.0 · Build73 — 공통 기하 기준 정렬·선택적 AI 교환 (2026-10-13)

- 기존 층 정렬에서 폐곡선·원·벽축과 레이어 단서를 비교하고 여러 강체 후보/잔여 오차/모호성을 검토할 수 있습니다. 원본 좌표·크기는 유지합니다.
- 검토한 건물 공통 기준을 저장·재사용하고 원본 변경을 확인합니다. 새 metadata history는 Undo/Redo와PPRJ 저장을 지원합니다.
- 국소 차이를 표시하고 기존 선택 Plan 위치 보정으로 연결합니다. 자동 형상 변형/구조 의미 인증은 하지 않습니다.
- 분석 이미지·정밀 JSON·한영 프롬프트를 로컬ZIP으로 저장하고 AI 결과JSON을 실제좌표로 검증·재계산·미리보기할 수 있습니다. 외부 자동전송/APIkey 없음.
- 재인식 시 정확한 수정 기록과 구형결과 보존으로 사용자Plan 편집을 보호하고 중복·미세틈·T접합 검토 단서를 제공합니다. 기존 wall/room/door/stair 검출 알고리즘과 결과 선택 흐름은 유지합니다.
- 기존 Plan/CAD/설정/저장/PDF/DXF 회귀와 실102k/합성104k검증. schema7 optionalcaps 유지. CONDITIONAL 개발 후보이며 정식RC·구조인증·배포 완료가 아닙니다.

## v0.51.0 · Build72

- 설정창을 일반·환경·Plan Mode·CAD Mode로 재구성하고 각 모드의 우클릭 설정/아이콘을 정리했습니다.
- 다른 PPRJ에서 도면 내용 없이 Plan 선 표시 설정만 가져올 수 있습니다.
- 신규 프로젝트 Plan 선 기본 굵기를 기존 2.2px로 복원하고 기본값 복원 기능을 추가했습니다. 기존 프로젝트에 저장된 사용자 설정은 유지합니다.
- 상단 프로젝트 이름을 연필 아이콘으로 안전하게 직접 수정할 수 있습니다. Enter/Esc 및 확인·취소 버튼을 지원합니다.
- 다른 이름으로 저장할 때 파일 이름을 지정하고 .pprj 확장자를 한 번만 사용하도록 정리했습니다.

## v0.50.0 · Build71 — 공유 CAD 블록·DXF·건축 시트 통합 후보 (2026-10-10)

- BLOCK/INSERT/EXPLODE와 격리된 BEDIT 정의 편집, nested matrix/ByLayer/ByBlock/owner selection/snap 및 inverse library transaction.
- editable semantic DXF graph, 5 DIMENSION kinds/DIMSTYLE/DSTYLE, Korean TEXT/MTEXT/HATCH holes, raw RO preservation diagnostics. 독립ezdxf 오류0/보정0, 외부CAD GUI 검증은 보류.
- DIMSTYLE 관리/기존객체 적용, DIMLINEAR, XLINE/RAY, native title block+metadata, 개별 mixed Sheet 용지·축척·PDF 및 재출력 중복 방지.
- PPRJ schema7/capability 확장, staged load rollback, 104k 일반 선 culling 보호. Plan/FM/PPKG/Build69 wall/Build70 output/text 계약 유지.
- FREEZE CANDIDATE — CONDITIONAL: human OSIME/외부 CAD/실도면 성능 편차 감사 남음. 정식 release/감사 완료 아님.

## v0.49.0 · Build70 — 출력·도면 위 문자 편집 통합 (2026-10-10)

- shared SVG/mm scene에서 실제 PDF 직접 저장·열기. A4~A0, 범위/축척/여백 유지, current view와 floor/saved Sheet 범위 추가.
- external DXF/PDF/image 기본 포함, 출력 전용 visible/opacity. PDF underlay만 최대300dpi raster, native/DXF vectors 유지. prepared asset 오류·stale document publish 방지.
- world-anchored TEXT/MTEXT inline editor, Plan floor annotation, height/alignment/rotation/wrap, IME event fence, native editing Undo 및 commit/cancel/history/persistence.
- Build69 all-wall common style 보존. Plan text는 CAD native 수정대상이 아닌 Plan Overlay RO. schema7 유지.
- actual Safari Build69 blank second page 재현, candidate actual PDF1page 및 direct/OS PDF 저장 확인. OS 인쇄 방향/100% 안내. 실제 OS IME 전체 조합은 부분 검증이며 RC 인증 아님.

## v0.48.1 · Build69 — Plan wall appearance parity (2026-10-10)

- Plan 수동 벽과 기존 자동 인식 벽이 동일한 프로젝트 공통 선 색상·굵기를 사용하도록 수정.
- Plan 시트/PDF SVG 벽 스타일에도 동일한 규칙 적용. 선택·호버 강조, 도면 geometry/두께/연결 정보, PPRJ schema7은 유지.
- Build68의 Safari 실인쇄·외부 참조 출력·문자 편집 개선은 이번 수정 범위 밖.

## v0.48.0 · Build68 — Plan/CAD integrated workflow and output (2026-10-10)

- Plan line/curve tools share four stroke types and project appearance; solid boundary participation, non-solid presentation, preserved host relationships.
- Read-only recognized space boundary highlight; clearer licensed tool icons and existing command/group grammar retained.
- Plan architectural objects now render in shared Sheet preview/print; simple per-floor Plan UI, CAD scale/margins/ranges preserved, native arcs and annotation marks improved.
- Region DXF linetype table and curved display export repaired; Plan curve copy translates center with endpoints.
- PPRJ schema7 compatible. Testing candidate: actual saved PDF/physical print/Safari/external CAD reader checks remain pending; external references are explicitly excluded from output.

## v0.47.0 · Build67 — Plan display tools and workflow polish (2026-10-09)

- Plan visual lines and arcs with per-object stroke pattern and project-global color/width/dash spacing; separate from structural wall/space recognition, schema7 optional metadata. Sheet SVG / DXF linetype support.
- Recognition: checkbox/action on left, recognized count on right; walls selected by default, prior applied state respected.
- Hinged double door first-leaf ratio (10–90%; 50:50 legacy), swing/selection/DXF geometry; menu grouping without legacy type migration.
- Shift drag: joined neighbor wall directions join constraint candidates; no automatic neighbor translation.
- Plan curve icon uses existing Tabler arc SVG; other generic icons kept pending user's choice, no custom icons generated.
- Test: Chromium injected-source 20/20, 0 page errors; inherited Build66 pure geometry 29/29 + 29/29; JS syntax and i18n parity checked. Full browser suite and physical PDF/Safari/reader checks NOT run.

## v0.46.0 · Build66

- 스냅 표시·민감도·원호 정확도·가까운 후보 우선순위와 그리기 중 임시 해제를 추가했습니다.
- Plan EX 결과 미리보기 및 연장 대상 소유권, 선택 객체 방향의 Shift 몸통 이동을 보완했습니다.
- Plan 계단 생성/편집/벡터 출력, 연결된 CAD 끝점 선택, 연결된 층·도면 영역 전환 및 Plan 존재 표시를 추가했습니다.
- 참조 파일의 최초 건물명 기본값, 다른 층 anchor를 이용한 선택 객체 위치 보정, 한글 명령 안내 및 펼치기/고정 명령 기록을 통합했습니다.
- 기존 schema7과 Build65 안정화 유지. 자동 영구 solver/공간 자동 변형 및 수동 검증 경계는 동반 내부 문서에 명시했습니다.

# v0.45.0 · Build64 — Post-RC Feature Fill candidate

## v0.45.1 · Build 65

- DXF: 미사용 BLOCK의 미지원 POLYLINE 때문에 전체 가져오기가 중단되던 문제 수정. 참조 미지원 데이터 오류와 제외된 요소 수 안내.
- 가져오기 실패·취소·연속 작업의 진행 표시 정리, 편집 DXF는 기존 도면을 보존한 채 준비 후 교체.
- 빈 도면의 새로 그리기/기존 DXF 수정하기 버튼이 canvas에 가려 클릭되지 않던 문제 수정.
- Plan 공간: 기존 허용 범위 내 작은 끝점 간격·T 접합과 두-wall 곡선 폐합, 잘못 닫히던 대각 틈 판정 교정. source 벽 좌표는 변경하지 않음.
- PPRJ schema7 및 기존 층 정렬/겹쳐보기/Region/구성품/Sheet/명령/저장·복구 유지.


- Added optional floor view alignment with manual anchors, conservative automatic ghost proposals, same-building camera continuity and read-only floor overlays. Geometry and schema7 remain unchanged.
- Added common canvas dim selection for Region bounds, temporary print ranges and alignment anchors; explicit apply/retry/cancel and stale-session/input guards.
- Added a contextual vector Component Browser and moved Plan elements behind CAD geometry/edit/annotation tools. Existing commands/Properties retained; menu icons and Sheet output wording made consistent.
- Replaced sheet prompts with A4–A0 paper, orientation, Region/multi-page/direct ranges, fit/fixed denominator, page margins, contain-only ratio expansion and shared physical preview/print mapping. Closed explicit range clipping and nested-preview CSS gaps.
- Preserved Build63 stabilization and Plan behaviors. This is an Astra candidate with manual platform/output/heap checks pending; see the companion reports.

---

# Changelog

## v0.44.2 · Build 63 — 2026-10-03

- Build61 Post Feature-Freeze audit의 남은 RC blocker **B61-05~B61-09**를 좁게 안정화했습니다. 신규 제품 기능, schema, capability 변경은 없습니다.
- **B61-05 Region RR × Annotation v2**: 기존 frozen Region working-set/ownership 정책은 유지하고, RR geometry transform을 공통 similarity transform과 정합시켜 Dimension/Hatch/Leader/Text까지 함께 회전합니다. Leader를 Region bounds에 포함하고, RR에서 Hatch source-boundary ownership은 유지합니다.
- **B61-06 Sheet blank popup**: 출력 HTML/SVG를 self-contained Blob 문서로 준비한 뒤 사용자 gesture에서 blank window를 열고 opener를 즉시 끊은 후 Blob으로 이동합니다. popup이 실제로 열리지 않으면 Sheet/history를 변경하지 않습니다.
- **B61-07 Sheet physical scale**: 종이 전체 mm 좌표계와 10mm printable viewport를 분리했습니다. nested viewport의 world 크기를 `printable-mm × scale denominator`로 두어 생성 SVG 기준 1:100에서 모델 1000mm가 정확히 10mm가 됩니다. 브라우저/프린터의 실제 100% 출력은 여전히 hands-on 검증 대상입니다.
- **B61-08 large snapshot history**: 기존 60-entry cap과 함께 history+future 전체에 **96 MiB 추정 retained-byte budget**을 적용합니다. 가장 먼 Undo/Redo entry부터 제거하되 각 방향의 가장 가까운 1-step은 보존합니다. 이는 JS heap 자체를 96 MiB로 보장하는 것이 아니라 대형 snapshot 문자열의 무제한 retained copy를 막는 1차 안정화 경계입니다.
- **B61-09 Region DXF Annotation v2**: full/Region export가 공통 Annotation LINE/TEXT fallback helper를 사용하도록 정리했습니다. Region clipping/layer 정책은 그대로 유지하면서 Leader, radius/diameter/angular/aligned Dimension, multiline text, Hatch boundary를 누락하지 않습니다.
- Verification: Build63 Stabilization2 **14/14 PASS** + Build62/61 inherited browser suites 포함 **141/141 PASS**, page/console error 0. Product JS syntax **34/34**, i18n EN/KO **926/926** exact parity, local HTML refs **41/41**, Build63 static contracts 전체 PASS.
- B61-01~09은 코드/자동회귀 기준으로 모두 수정 대상이 반영됐지만 **아직 RC 승인으로 간주하지 않습니다**. Astra blocker-closure 재검증, Safari/Retina, 실제 PDF/종이 100% 축척, 외부 CAD reader의 full/Region DXF, 102,852-object 장시간 history/GC 실사용 검증이 남아 있습니다.
- 호환 bugfix/stabilization이므로 **v0.44.1 → v0.44.2 PATCH**, 새 usable artifact이므로 **Build62 → Build63**입니다. PPRJ schema7 유지.

## v0.44.1 · Build 62 — 2026-10-03

- Build61 Post Feature-Freeze read-only audit에서 확인된 1차 RC blocker 중 **B61-01~B61-04**를 안정화했습니다. 새 기능 확대나 schema/capability 변경은 없습니다.
- **B61-01 저장/recovery race**: 저장 시작 시 `projectId + documentWriteEpoch + sessionKind` revision을 캡처하고, 완료 시 같은 revision일 때만 clean 처리·파일 핸들 연결·recovery 정리를 수행합니다. 저장 도중 새 편집이 생기면 이전 revision의 저장 완료는 현재 작업을 clean으로 만들지 않으며 새 recovery를 지우지 않습니다. browser/file/recovery write는 각각 직렬화합니다.
- **B61-02 Region delete Undo**: history snapshot에 lightweight `linkedCadRegion` membership을 포함해 Region 삭제 Undo/Redo에서 연결 Reference ID/placement/layer membership을 복원합니다. DXF/PDF/image의 heavy source resource를 history에 deep-copy하지 않습니다.
- **B61-03 직접 drag 취소**: gesture 시작 상태의 geometry/topology/history/future/selection을 별도 cancel snapshot으로 보관하고 Escape·pointercancel·tool change·window blur에서 gesture 전체를 rollback합니다. 이전 명령의 Undo를 대신 호출하지 않습니다.
- **B61-04 parent Arc canonical geometry**: coincident endpoint 편집으로 간접 변경되는 parent arc도 기존 midpoint control을 기준으로 analytic center/radius/start/sweep를 재계산합니다. 재계산 불가 시 parent endpoint 변경을 되돌립니다. Build60의 body-drag isolation 계약은 그대로 유지합니다.
- 사용자가 실사용에서 발견한 시작화면 보호를 함께 정리했습니다. **샘플 도면은 disposable sample session**으로 열려 `현재 도면 계속하기`를 차지하거나 recovery/current slot을 덮어쓰지 않습니다. 샘플 진입 전 기존 current workspace가 있으면 메모리에 보존하고 Continue로 복귀할 수 있습니다.
- 현재 작업을 실제로 교체하는 `프로젝트 열기`, PPKG open, editable DXF open, 새 도면/recovery open 경로는 공통 workspace-replacement guard를 사용합니다. dirty 작업은 기본 포커스를 `취소`에 두고 `저장하고 계속 / 저장하지 않고 계속 / 취소`, clean 작업은 `작업 바꾸기 / 취소`를 제공합니다. 브라우저에 저장된 Continue 프로젝트만 있는 상태에서 새 blank Plan/CAD를 시작하는 경우도 보호합니다.
- Verification: 기존 Build61 browser regression **112/112 PASS** + Build62 Stabilization1 **15/15 PASS**, page/console error 0. Product JS syntax **34/34**, i18n EN/KO **926/926** exact parity, local HTML refs **41/41**, Build62 static contracts 모두 PASS.
- **B61-05~B61-09는 의도적으로 이번 빌드에서 건드리지 않았고 여전히 다음 Stabilization 범위**입니다. 따라서 Build62를 RC 승인 완료로 간주하지 않습니다.
- 호환 bugfix/stabilization이므로 **v0.44.0 → v0.44.1 PATCH**, 새 usable artifact이므로 **Build61 → Build62**입니다. PPRJ schema7 유지.

## v0.44.0 · Build 61 — 2026-10-02

- 사용자 실사용 요청에 따라 **도면 영역 맞춤**을 Plan/CAD 공통 View 기능으로 추가했습니다. CAD에서는 현재 작업 영역, Plan에서는 현재 층에 연결된 도면 영역을 우선 사용하며, 단일 영역만 존재할 때는 그 영역을 안전한 fallback으로 사용합니다. 여러 영역이 있으나 현재 대상이 모호하면 메뉴 항목을 숨겨 잘못된 영역으로 이동하지 않습니다.
- 도면 영역 맞춤은 영역 경계 자체만 기준으로 기존 `fitBounds` 여백 규칙을 사용하므로, 도면 밖에 멀리 떨어진 객체가 있어도 카메라 중심/배율에 영향을 주지 않습니다. 기존 `화면 맞춤`과 `전체 범위`는 그대로 유지합니다.
- 시작화면의 `이어하기` / `추가 도구`에서 바깥 container-card 표면을 제거했습니다. 두 섹션은 제목만 남고, PPRJ/PPKG/current drawing/플랜 병합/DWG2DXF가 각각 독립 카드로 같은 surface level에서 보입니다.
- `DWG2DXF`는 카드 전체가 웹앱 열기 동작을 담당합니다. PieniPlan 시작화면의 중복 GitHub 링크는 제거하고, GitHub 진입은 DWG2DXF 웹앱 내부에 맡깁니다.
- Build60의 Plan body-drag isolation, 2px hover lift, Plan/CAD icon removal, intro wrap 수정은 그대로 유지합니다.
- PPRJ는 schema7 그대로이며 migration/capability 변경이 없습니다. 새 사용자 기능이 추가되어 **v0.43.2 → v0.44.0 MINOR**, 새 usable artifact이므로 **Build60 → Build61**입니다.

## v0.43.2 · Build 60 — 2026-10-02

- Feature Freeze를 유지한 **Plan direct-manipulation 안정화 + 시작화면 polish PATCH**입니다. PPRJ는 schema7 그대로이며 migration/capability 변경이 없습니다.
- P 형태 샘플 도면에서 연결된 벽/곡선을 하나씩 몸통 drag했을 때 인접 벽의 끝점이 따라 움직이거나 늘어나면서 도형이 해체되는 실사용 회귀를 수정했습니다.
- Plan Mode 직접 조작 문법을 명확히 분리했습니다: **벽/곡선 몸통 drag = 선택 객체만 강체 이동 + Wall-to-Wall 접합 해제**, **끝점 handle drag = persistent junction 편집**입니다. 문·창·연결 치수처럼 `wallId/t`로 host되는 의미 요소는 선택 벽과 함께 유지됩니다.
- Shift whole-body constraint는 기존처럼 GLOBAL H/V 또는 연결선 기준 평행/수직 방향을 제공하지만, 이웃 벽 geometry를 끌고 가지 않습니다.
- 시작화면의 hover를 background/border/shadow 변화만으로 끝내지 않고 `translateY(-2px)`을 더해 카드가 살짝 떠오르는 느낌으로 강화했습니다. Reduced Motion에서는 이동을 제거합니다.
- Plan Mode / CAD Mode 카드 위의 작은 장식 아이콘을 제거하고 카드 높이/상단 여백을 정리했습니다. 상단 `첫 공구함` 설명 폭을 넓혀 한국어 마지막 `다.`가 단독 줄로 떨어지는 현상을 없앴습니다.
- 공개 README를 제품 소개 중심으로 축약하고, PieniPlan의 출발점과 **Plan Mode → Facility Manager reader/추가 편집 흐름**을 핵심 관계로 다시 명시했습니다.
- Verification: Plan body-drag focused Chromium **12/12 PASS**, start-screen **16/16**, Final Feature Fill **13/13**, CAD Core2 **16/16**, Stage4 **10/10**, Legacy **21/21**, Annotation/Reference **12/12**. Product JS syntax **34/34**, i18n EN/KO **920/920**, local refs **41/41**, 테스트 대상 page/console error 0.

## v0.43.1 · Build 59 — 2026-10-02

- Feature Freeze를 유지한 **시작화면 polish PATCH**입니다. 기능·geometry·storage/schema 계약은 변경하지 않았습니다.
- 시작화면의 최대 폭을 줄여 넓은 화면에서도 핵심 선택지가 한 덩어리로 읽히게 했고, `Plan Mode` / `CAD Mode` 이름을 더 큰 주 제목으로 올려 두 작업공간의 위계를 강화했습니다.
- 상단 설명을 `여기서 고르는 것은 첫 공구함뿐입니다` 메시지로 통합하고, 하단의 중복 안내 문구를 제거했습니다.
- `이어하기` 안의 `프로젝트 열기 (.pprj)` / `플랜 패키지 열기 (.ppkg)` / `현재 도면 계속하기`를 같은 row 문법으로 통일했습니다. 현재 도면만 accent surface로 강조하며, 파일명과 browser-saved/current-work action을 상태에 맞게 표시합니다. 사이트 데이터 삭제 안내는 현재 도면 카드 안으로 이동했습니다.
- `플랜 패키지 열기` 설명에 단일 건물 또는 여러 건물이 포함될 수 있음을 명시했습니다.
- `DWG2DXF`는 실제 웹앱의 `icon-192.png`를 사용하고 `DWG2DXF 열기`와 `GitHub에서 보기`를 분리했습니다. 네트워크에서 아이콘을 불러오지 못하면 기존 DWG/DXF badge가 fallback으로 남습니다.
- 시작 카드/이어하기/추가 도구 hover를 위치 이동 없이 background/border/shadow가 약 170ms로 자연스럽게 스며드는 방식으로 통일했고 `prefers-reduced-motion`을 존중합니다.
- Verification: Build59 start-screen Chromium **21/21 PASS**, Final Feature Fill **13/13**, CAD Core2 **16/16**, Stage4 **10/10**, Legacy **21/21**, Annotation/Reference **12/12**. JS syntax **34/34**, i18n EN/KO **920/920**, local refs **41/41**, 테스트 대상 page/console error 0. 오프라인 자동화에서는 외부 DWG2DXF icon request를 stub하고 URL/구조를 별도로 검증했습니다.

## v0.43.0 · Build 58 — 2026-10-02

- Feature Freeze 전 **Final Feature Fill**을 완료했습니다. CAD Draw에 `REC/RECTANG/RECTANGLE`, `C/CIRCLE`, `A/ARC`를 정식 authoring command로 열어 Rectangle, analytic Circle, standalone analytic Arc를 직접 작성할 수 있습니다.
- `ARRAY (AR)`에 **Polar Array**를 추가했습니다. 중심점 → 전체 항목 수 → 채움 각도(Enter 기본 360°) 흐름이며 analytic Circle/Arc와 persistent PLINE을 similarity transform으로 유지합니다. 기존 `AR → 열/행/간격` rectangular 입력은 첫 숫자를 열 개수로 해석해 하위호환을 유지합니다.
- persistent PLINE grip 편집에 **vertex 삽입/삭제**를 추가했습니다. edge 우클릭 또는 더블클릭으로 삽입하고 vertex 우클릭으로 삭제합니다. 기존 owner/source edge identity를 가능한 범위에서 유지하고 ARC 삽입은 analytic sweep을 정확히 분할합니다. 혼합/비호환 curved topology 삭제는 근사하지 않고 fail-closed합니다.
- `A/ARC`와 `AR/ARRAY` 같은 prefix 충돌에서 정확히 입력한 command를 autocomplete prefix 후보보다 우선하도록 command matching을 정리했습니다.
- 현재 구현과 모순되던 `STRETCH 미지원`, `ARRAY rectangular only`, `Circle / Arc` 묶음 표기 등 runtime 도움말/README의 stale 상태 문구를 정리했습니다.
- 저장 형식은 **PPRJ schema7 그대로**이며 새 capability를 요구하지 않습니다. Build57 Annotation v2 / PDF reference 및 기존 CAD Core2 동작을 유지합니다.
- Verification: Build58 focused Chromium **13/13 PASS**, CAD Core2 inherited **16/16**, Stage4 **10/10**, Legacy **21/21**, Annotation/Reference **12/12**, pure Final Feature Fill core **6/6**. JS syntax **34/34**, i18n EN/KO **918/918**, local refs **41/41**, page/console error 0.

## v0.42.0 · Build 57 — 2026-10-02

- Annotation / Output 2차 feature-fill을 추가했습니다. `MT/MTEXT` 여러 줄 문자와 줄바꿈/폭, `LE/LEADER` Callout, `DRA` 반지름, `DDI` 지름, `DAN` 각도, `DCO` 연속, `DBA` 기준선 치수를 persistent CAD 객체로 저장합니다.
- HATCH에 ANSI31 / Cross / Solid 패턴, 각도, 간격 편집과 기존 draw-order 조절을 연결했습니다. source boundary가 남아 있는 경우 경계 업데이트 흐름도 보존합니다.
- Sheet/PDF quick output이 여러 줄 문자, Leader, 고급 Dimension, Hatch 패턴을 반영합니다. 고급 주석의 DXF R12 출력은 LINE/TEXT 호환 fallback을 사용합니다.
- Reference 2차로 PDF 참조를 추가했습니다. PDF 첫 페이지를 브라우저 내장 PDF 렌더러 underlay로 표시하고, 배치/불투명도/축척/사각 Clip을 유지합니다.
- 이미지/DXF/PDF 참조에 원본 이름·크기·수정시각·SHA-256 source metadata를 기록하고, 사용자가 원본 파일을 다시 선택하면 수동 재연결 및 변경 여부를 비교합니다. 브라우저 보안 모델 때문에 로컬 파일을 백그라운드에서 자동 감시하지는 않습니다.
- PPRJ를 schema7로 올리고 `cad.annotation.v2`, `reference.pdf.v1` capability를 추가했습니다. schema5 Polyline 및 schema6 Annotation v1 프로젝트는 계속 검증/열기 가능하도록 유지합니다.
- Build56 시작화면/P 샘플과 Build55 CAD Core2 동작을 회귀검사로 유지했습니다.

## v0.41.1 · Build 56 — 2026-10-02

- 시작화면의 정보 위계를 다시 정리했습니다. `Plan Mode · 빠른 평면도` / `CAD Mode · DXF 도면`에서 모드 이름을 주 제목으로 올리고 설명을 더 사용자 친화적으로 다듬었으며, 진입 CTA를 카드 오른쪽 아래에 정렬했습니다.
- `현재 도면 이어하기`와 PPRJ/PPKG 열기를 하나의 **이어하기** 카드로 묶었습니다. 이어갈 작업이 없을 때도 카드 구조가 유지되고 자연스러운 empty state를 표시합니다. 브라우저 사이트 데이터 삭제 시 browser-saved project/recovery data가 사라질 수 있다는 안내를 추가했습니다.
- `플랜 병합`과 외부 보조도구 `DWG2DXF`를 동일 크기의 **추가 도구** 카드로 묶고, DWG2DXF는 별도 변환 badge로 시각적 위계를 높였습니다.
- `샘플 도면으로 둘러보기`를 하단의 가벼운 진입 버튼으로 이동하고, 기존 사각형 샘플을 PieniPlan 아이콘을 연상시키는 **P 형태의 실제 editable Plan 도면**(직선/곡선 벽, 문, 창, 치수)으로 교체했습니다.
- 기능/저장 schema는 변경하지 않습니다. PPRJ schema6 + 기존 capabilities와 Build55 CAD Core 2 동작을 그대로 유지합니다.

## v0.41.0 · Build 55 — 2026-10-02

- CAD Core 2 feature-fill: 일반 CAD source 객체에 selection-first `MOVE (M)`, `COPY (CO)`, `ROTATE (RO)`, `MIRROR (MI)`, uniform `SCALE (SC)`를 추가했습니다. 기존 Drawing Region 회전은 `RR / REGIONROTATE`로 분리해 보존합니다.
- `STRETCH (S)` crossing/control-point 편집, rectangular `ARRAY (AR)`, 2-point `ALIGN (AL)`(+ 선택적 uniform scale)을 추가했습니다.
- `CHAMFER (CH)`를 primitive LINE↔LINE 및 persistent PLINE 내부 인접 LINE↔LINE 코너에 추가했습니다. PLINE owner/source edge identity는 가능한 범위에서 유지하며 새 bevel topology에만 fresh ID를 부여합니다.
- CAD selection에 Previous / Last / Select Similar command, Option/Alt-click overlap cycling을 추가했습니다.
- persistent PLINE 선택 시 vertex grip을 표시하고 각 vertex를 직접 drag 편집할 수 있게 했습니다. 500 vertex를 넘는 owner는 화면 grip 폭증을 피하기 위해 개별 grip 표시를 생략합니다.
- transform은 LINE/CIRCLE/ARC/TEXT/DIMENSION/HATCH/persistent PLINE의 analytic geometry를 유지하며, non-uniform scale/ellipse 변환은 이번 범위에 포함하지 않습니다.
- Verification: CAD Core 2 focused Chromium **16/16 PASS**, inherited Stage4 **10/10**, legacy geometry/Polyline **21/21**, pure Core 2 **8/8**, Polyline Modify core **11/11**, static JS **32/32**, i18n EN/KO **826/826**, local refs **39/39**.

## v0.40.0 · Build 54 — 2026-10-02

- Annotation/Sheet Stage4 최소 수직 단면을 구현했습니다.
- CAD `TEXT (T)`, 정렬 치수 `DLI/DIM`, 닫힌 PLINE 기반 `HATCH (H)` 작성 지원.
- 주석 객체를 PPRJ schema6 / `cad.annotation.v1` capability로 저장·재열기합니다.
- File → Sheet / PDF 및 `SHEET/PLOT/PRINT`로 현재 CAD 뷰 중심을 A3/A4, portrait/landscape, 지정 축척 시트로 저장하고 브라우저 인쇄/Save as PDF 경로를 엽니다.
- Sheet 출력은 CAD 레이어의 printable 설정을 존중합니다.
- Build53의 CAD L/PL Shift 45° + Base Axis 임시 제약을 포함합니다.
- 104k 실제 프로젝트 성능 검증은 사용자 결정대로 Stabilization 단계로 보류합니다.

## v0.39.0 · Build 53 — 2026-10-02

- CAD `L` / `PL`에서 Shift 임시 제약을 기존 90° ORTHO 반전이 아니라 **가까운 45° 방향 계열**로 확장했습니다.
- Base Axis가 설정되어 있으면 Shift 후보에 **Base-Axis 기준 45° 계열**도 함께 포함합니다.
- F8 ORTHO, F10 POLAR의 persistent 상태는 그대로 유지하며 Shift는 작성 중 임시 제약으로만 작동합니다.
- Build52 Curve Reconstruction 및 Build51 Polyline Modify 계약은 변경하지 않았습니다.

## v0.38.0 · Build 52 — 2026-10-02

- Added semi-automatic **Curve Reconstruction (`CR`)** in both CAD and Plan modes. Users select curve fragments, review a live fitted-circle preview, click included fragments again to exclude them, use **Find more** to add nearby matching candidates, then explicitly commit the result.
- CAD reconstruction currently accepts editable primitive **LINE / ARC** fragments on the same editable layer and appearance, replacing them atomically with one analytic `cadArc`. Persistent Polyline owners are intentionally kept intact rather than partially exploded.
- Plan reconstruction converts safe wall fragments into one persistent **Curved Wall** while preserving wall thickness and CAD-recognition provenance where possible. It fails closed when selected walls have hosted openings/dimensions, external wall relations, geometric constraints, incompatible layers, or materially different thicknesses.
- Reconstruction is preview-only until explicit commit. CAD uses the existing ChangeSet history path; Plan uses project history, and both support Undo/Redo and normal PPRJ persistence without changing schema5 / PPKG schema1.
- Added a pure circle-fit/candidate module (`modules/cad/curve-reconstruction.js`) with conservative residual/radius/sweep guards and explicit exclusion handling for Find more.
- Verification: Curve Reconstruction pure core **7/7 PASS**, focused Chromium **13/13**, inherited focused **21/21**, full **14/14**, PLINE baseline **11/11**, Context baseline **7/7**, command lifecycle **8/8**, Shift **3/3**, JOIN **7/7**, OFFSET input **7/7**, OFFSET **8/8**, FILLET **11/11**, Polyline Modify **10/10**. Current-schema P0 **28/28** and Polyline Modify core **11/11** remain PASS. Product JS syntax **30/30**, i18n **774/774**, local HTML refs **37/37**. Safari/Retina hands-on remains to be verified.

## v0.37.0 · Build 51 — 2026-10-02

- Completed the persistent Polyline **FILLET** family for adjacent LINE↔LINE, LINE↔ARC and ARC↔ARC corners. The solver uses exact tangent loci, keeps retained source ARC segments on their original circle locus, preserves existing owner/edge identity where possible, and fails closed on degenerate or ambiguous solutions rather than linearizing curves.
- Added explicit persistent Polyline **Close / Open** actions in Properties and the object context menu. Close adds one straight last→first closing edge with fresh topology; Open removes that stored closing edge. JOIN still does not silently auto-close loops.
- Improved Polyline **JOIN** guidance without changing its geometry contract: after the first open source is selected, both eligible source endpoints are highlighted and the prompt explicitly asks for a second open object whose endpoint touches one of them.
- Added integrated Polyline Modify verification across TRIM / JOIN / OFFSET / FILLET / Close / Open, including Undo/Redo and PPRJ save→reload. PPRJ remains schema5 with `cad.polyline.lineArc.v1`; PPKG remains schema1.
- Verification: Build51 Polyline Modify core **11/11 PASS**, integrated browser regression **10/10**, FILLET **11/11**, command lifecycle **8/8**, OFFSET input **7/7**, OFFSET **8/8**, JOIN **7/7**, Shift **3/3**, PLINE baseline **11/11**, Context baseline **7/7**, focused **21/21**, full **14/14**. Pure BREAK/EXTEND/TRIM/JOIN **9/9 each**, OFFSET **7/7**, current-schema P0 **28/28**. Product JS syntax **29/29**, i18n **758/758**, local HTML refs **36/36**.

## v0.36.0 · Build 50 — 2026-10-01

- Added the first persistent Polyline **FILLET** gate. `F` / Modify → Fillet accepts a radius, then two adjacent LINE segments on the same open or closed `cadPolyline` owner.
- FILLET keeps the Polyline owner and both original adjacent LINE edge IDs, moves the shared corner vertex to the incoming tangent point, and inserts one fresh tangent vertex plus one fresh ARC edge. Primitive LINE↔LINE FILLET remains unchanged.
- The two clicks identify the exact adjacent segments. Non-adjacent segments, same-segment picks, oversize radii, cross-owner Polyline picks, and LINE↔ARC / ARC↔ARC corners fail closed rather than guessing or approximating.
- Added Fillet to the CAD Modify Ribbon/context flow with the same radius-entry focus behavior as OFFSET and transient source highlight behavior from Build49.
- PPRJ remains schema5 with `cad.polyline.lineArc.v1`; PPKG remains schema1. Existing open-Polyline Close/Open, Curve Reconstruction and Annotation/Sheet Stage4 remain separate gates.

## v0.35.1 · Build 49 — 2026-10-01

- Fixed OFFSET command input focus: after `O` starts, the Command Console now keeps focus for immediate distance entry; invalid distance input stays editable, and a valid distance advances to canvas source selection without requiring a manual click back into the command field.
- Added a transient Modify-source highlight after OFFSET/other native Modify source selection so a persistent Polyline is visibly acknowledged before the result-side click. This highlight is command state only and does not alter document selection; it clears on cancel/finish.
- Kept the Build48 Polyline OFFSET geometry/topology contract unchanged. No FILLET work is included in this PATCH; PPRJ remains schema5 with `cad.polyline.lineArc.v1`, PPKG remains schema1.
- Verification: Build49 OFFSET-input focused Chromium **7/7 PASS**, command lifecycle **8/8**, OFFSET regression **8/8**, inherited focused **21/21**, full **14/14**, PLINE baseline **11/11**, Context baseline **7/7**, JOIN **7/7**, Shift regression **3/3**. Pure OFFSET **7/7**, JOIN/TRIM/EXTEND/BREAK **9/9 each**, current-schema P0 **28/28**. Product JS syntax **29/29**, i18n **749/749**, local HTML refs **36/36**.

## v0.35.0 · Build 48 — 2026-10-01

- Expanded **OFFSET (O)** to persistent open/closed `cadPolyline` owners while preserving the existing primitive LINE/CIRCLE/ARC OFFSET path.
- Polyline OFFSET creates a new owner and never mutates the source. The side click chooses one consistent traversal-relative side; LINE edges stay parallel and ARC edges stay concentric with their signed traversal preserved.
- Adjacent offset LINE/ARC supports are joined analytically at their local intersection. Ambiguous/unresolved joins and collapsed ARC radii fail closed instead of silently approximating geometry.
- New offset owners, vertices and edges receive fresh IDs at commit; the source owner and every source sub-ID remain untouched. Undo/Redo and PPRJ validation continue through one CAD ChangeSet. PPRJ remains schema5 with `cad.polyline.lineArc.v1`; PPKG remains schema1.
- Carried forward the Build47 command-lifecycle repair so Enter/Space can normally finish the active CAD command and an exact new command can supersede an active command without requiring a preliminary Esc. PLINE local keywords and numeric/coordinate command input remain local to their active command.
- Verification: OFFSET focused Chromium **8/8 PASS**, OFFSET pure **7/7**, command lifecycle **8/8**, inherited focused **21/21**, full **14/14**, PLINE baseline **11/11**, Context baseline **7/7**, JOIN focused **7/7**, Shift regression **3/3**, JOIN/TRIM/EXTEND/BREAK pure **9/9 each**, current-schema P0 **28/28**, product JS **29/29**, resource refs **65/65**, i18n **749/749**, index local refs **36/36**. Safari/Retina hands-on OFFSET and integrated 104k real-project performance remain unverified.

## v0.34.1 · Build 47 — 2026-10-01

- Fixed CAD command lifecycle behavior that could leave the previous command owning input after the user had finished it, forcing an unnecessary Esc before the next command.
- Enter/Space now performs a normal finish for active non-continuous CAD commands and returns to Select. LINE/PLINE keep their explicit continuous-command finish path.
- Typing an exact global command while another CAD command session is active now supersedes the old session directly. PLINE-local `LINE/ARC/BACK/CLOSE` keywords and numeric/coordinate input are still dispatched to the active command rather than stolen by global command resolution.
- Focused Chromium lifecycle regression **7/7 PASS**. This PATCH was used as the clean command-state baseline for Build48; JOIN geometry/topology was not changed.

## v0.34.0 · Build 46 — 2026-10-01

- Added **JOIN (J)** for persistent open `cadPolyline` owners while preserving the existing primitive `cadLine` JOIN path.
- Polyline JOIN accepts exactly one coincident terminal endpoint pair. It does not bridge gaps, guess interior attachments, combine mismatched owner metadata, join closed owners, mix LINE↔Polyline topology, or silently close a loop.
- The first selected Polyline owner and its shared terminal vertex survive. The second junction vertex retires while all other retained vertex/edge IDs remain stable. Required traversal reversal preserves edge identity and the analytic ARC locus while flipping signed bulge direction as needed.
- JOIN uses the existing CAD operation preview and one ChangeSet commit, so Undo/Redo and PPRJ save/reopen remain atomic. PPRJ stays schema5 with `cad.polyline.lineArc.v1`; PPKG stays schema1.
- Updated Modify Ribbon, command help/shortcut text, Context metadata, and README for the now-ready JOIN command. Polyline OFFSET and FILLET remain the next gates; post-authoring Close/Open remains separate.
- Verification: JOIN focused Chromium **7/7 PASS**, JOIN pure **9/9 PASS**, inherited focused **21/21**, full **14/14**, PLINE baseline **11/11**, Context baseline **7/7**, Shift regression **3/3**, TRIM/EXTEND/BREAK pure **9/9 each**, existing core **85/85**, product JS **29/29**, resource refs **65/65**, i18n **749/749**, index local refs **36/36**. Build46 JOIN still needs real Safari/Retina use confirmation.

## v0.33.1 · Build 45 — 2026-10-01

- Fixed a CAD TRIM modifier-state regression where a stale internal Shift state could make a normal Polyline TRIM click execute the temporary EXTEND path instead, producing `해당 방향에서 연장할 경계를 찾지 못했습니다.` even though Shift was not held.
- Pointer move/down now resynchronize CAD Shift state from the actual pointer event, and TRIM/EXTEND commit receives that event modifier explicitly so preview and commit use the same modifier state.
- Preserved intentional CAD Shift inversion: holding Shift during TRIM still temporarily requests EXTEND, while Plan Mode Shift remains geometry-constraint-only.
- No Polyline topology/schema contract changed; ARC TRIM continues to use the Build44 analytic geometry path. PPRJ remains schema5 with `cad.polyline.lineArc.v1`; PPKG remains schema1.

## v0.33.0 · Build 44 — 2026-09-30

- Expanded **TRIM (TR)** to persistent `cadPolyline`. The clicked analytic edge is the local trim domain; valid interior cutter crossings split that edge into intervals and the interval under the click is removed without silently consuming neighboring edges.
- Added straight and ARC Polyline trimming. Retained ARC fragments stay on the same circle and signed traversal while authoritative bulges are recomputed.
- Open Polyline TRIM can leave one or two open owners; closed Polyline TRIM removes the clicked interval and reopens the remaining traversal as one owner. Existing retained vertex/edge IDs survive where possible, while new cut boundaries and additional owners receive fresh IDs at commit.
- Another Polyline can act as a read-only TRIM cutter. Hidden/work-range-excluded geometry remains ineligible, locked targets fail before mutation, and Undo/Redo commits topology changes atomically through the existing CAD ChangeSet path.
- Added a subtle **DWG2DXF** helper to the PieniPlan start screen and README for users who need to prepare a DWG as DXF. DWG2DXF remains a separate optional tool rather than a required PieniPlan component.
- Deferred Polyline JOIN/OFFSET/FILLET, post-authoring Close/Open, Curve Reconstruction, and Stage4 to later gates; PPRJ schema5 and `cad.polyline.lineArc.v1` remain unchanged.
- Verification: Build44 focused Chromium **21/21 PASS**, inherited full Chromium **14/14 PASS**, PLINE baseline **11/11 PASS**, Context Menu baseline **7/7 PASS**, Polyline TRIM pure **9/9 PASS**, EXTEND pure **9/9 PASS**, BREAK pure **9/9 PASS**, existing CAD core **85/85 PASS**, product JS syntax **29/29 PASS**, i18n **EN/KO 746/746** exact parity/no duplicates, local refs **36/36**, browser page/console errors **0**. Safari/Retina and integrated 104k real-project performance remain real-device/fixture checks, not claimed here.

## v0.32.0 · Build 43 — 2026-09-30

- Expanded **EXTEND (EX)** to persistent `cadPolyline` as the next P3 Modify gate. Open polylines can extend from the first or last terminal segment; clicking an interior segment never guesses a distant endpoint, and closed polylines remain intentionally unsupported in this gate.
- Added both straight and ARC terminal extension. Straight segments continue on their terminal ray; ARC segments stay on the same circle and signed traversal direction while recomputing the authoritative bulge. Owner, vertex, and edge IDs remain unchanged because EXTEND moves only the terminal vertex/curve endpoint and does not split topology.
- Polyline EXTEND uses the nearest valid visible/snappable boundary and can use another Polyline as a read-only boundary. Hidden/work-range-excluded geometry remains ineligible.
- Extended the Polyline owner spatial-tree broad phase with bounds-predicate ray traversal so pointer preview does not fall back to a flat scan across Polyline owners.
- EXTEND preview now renders the actual extension geometry: dashed straight continuation for LINE terminal edges and a true curved ARC continuation for ARC terminal edges. Existing cadLine EXTEND and Shift TRIM/EXTEND grammar are preserved.
- Deferred Polyline TRIM/JOIN/OFFSET/FILLET and Curve Reconstruction to later gates; schema5 and `cad.polyline.lineArc.v1` remain unchanged.
- Verification: Build43 focused Chromium **14/14 PASS**, inherited full Chromium **14/14 PASS**, PLINE baseline **11/11 PASS**, Context Menu baseline **7/7 PASS**, new Polyline EXTEND pure core **9/9 PASS**, Polyline BREAK pure core **9/9 PASS**, existing CAD core **85/85 PASS**, product JS syntax **29/29 PASS**, i18n **EN/KO 744/744** exact parity/no duplicates, page/console errors **0**. Safari/Retina and integrated 104k real-project performance remain real-device/fixture checks, not claimed here.

## v0.31.0 · Build 42 — 2026-09-30

- Added the first topology-changing persistent Polyline Modify command: **BREAK (BR)** now accepts `cadPolyline` as well as the existing `cadLine` path. Open polylines can split into two owners; closed polylines remove the first-pick→second-pick forward path and become one open owner.
- Defined and implemented BREAK identity rules: untouched vertex/edge IDs survive, the first retained fragment of a split edge keeps the original edge ID, later retained fragments receive fresh IDs, the first retained owner keeps the original owner ID, and additional owners receive fresh IDs. Preview-only topology uses placeholder IDs so pointer movement never consumes persistent IDs.
- Preserved exact ARC loci during BREAK by deriving partial bulges from the retained signed sub-sweep. Positive/negative bulges and same-edge splitting are covered by focused pure tests.
- Unified active-command action metadata for the PLINE Context strip and Canvas right-click menu. While PLINE is active, `직선 / 호 / 되돌리기 / 닫기` are sourced from the same command-session `actions` description; the active choice is checked and unavailable actions remain visible but disabled. These ephemeral command actions do not create individual Settings rows.
- Added a ready **끊기 / Break** entry to the CAD Modify Ribbon and kept the existing `BR` command grammar. Locked/hidden/work-range policy remains authoritative before topology mutation, and Undo/Redo stores the change as one CAD ChangeSet.
- Deferred Polyline EXTEND/TRIM/JOIN/OFFSET/FILLET and Curve Reconstruction to later gates; schema5 and `cad.polyline.lineArc.v1` remain unchanged.
- Verification: Build42 focused Chromium **8/8 PASS**, PLINE baseline **11/11 PASS**, inherited full Chromium **14/14 PASS**, Context Menu baseline **7/7 PASS**, new Polyline BREAK pure core **9/9 PASS**, existing CAD core **85/85 PASS**, product JS syntax **29/29 PASS**, i18n **EN/KO 744/744** exact parity/no duplicates, page/console errors **0**. Safari/Retina and integrated 104k real-project performance remain real-device/fixture checks, not claimed here.

## v0.30.0 · Build 41 — 2026-09-30

- Opened the Astra P1/P2 persistent Polyline foundation as the first user-facing **P3 PLINE vertical slice** in CAD Mode. PLINE now authors one persistent `cadPolyline` owner instead of exploding the result into independent LINE/ARC objects.
- Added continuous straight-segment input plus ARC segment mode using endpoint + on-arc control point. The live preview and committed bulge use the same circle fit, and users can switch Line/Arc, Back the current draft, Close a valid chain, or finish an open chain with Enter/Space. Esc cancels without publishing draft geometry.
- Added typed CAD coordinates to PLINE, including absolute/relative input through the existing unit parser and command grammar.
- Added whole-owner Polyline interactions without topology edits: direct body Move, Duplicate with fresh owner/vertex/edge IDs, 90° Rotate, left/right and up/down Mirror, Properties topology summary, Selection, Undo/Redo, and PPRJ schema5 save/reopen. Similarity transforms preserve owner/vertex/edge identity; mirrors reverse bulge sign as required.
- Added a compact PLINE Context strip (`직선 / 호 / 되돌리기 / 닫기`) and transient line/arc preview. The persistent model is not changed until final commit.
- Preserved Build40 Context Menu/Settings override behavior, Build38 Layer reveal, Build37 Layer policy, Build35 Components, and the existing P1/P2 Render/Selection/Snap/GeometryQuery cache/index architecture.
- Intentionally did **not** add Polyline TRIM/EXTEND/BREAK/JOIN/OFFSET/FILLET, Curve Reconstruction, associative annotation, or Sheet expansion. Those remain separate gates because they can change topology identity/remapping rules.
- Verification: Build41 focused Chromium regression **11/11 PASS**, Build41 inherited full Chromium regression **14/14 PASS**, core pure suites **85/85 PASS**, product JS syntax **29/29 PASS**, i18n **EN/KO 742/742** with exact key parity and no duplicates. Browser page/console errors **0** in both regression runs. Safari/Retina feel remains a real-device check.

## v0.29.1 · Build 40 — 2026-09-30

- Fixed Context Menu `Show` override coexistence for the Select group. `Return to Select` is now treated as an always-executable, idempotent command whose **Auto** recommendation appears only when another tool is active; if the user explicitly sets it to **Show**, it can remain visible even while Select is already active.
- Preserved additive `Show` semantics across distinct commands: setting both `Return to Select` and `Define Drawing Region` to **Show** keeps both commands in the same right-click menu instead of letting recommendation state suppress one of them.
- `Show` still does not bypass real mode/object/permission/lock applicability for commands that are genuinely unavailable. No project schema, geometry, Layer, Polyline, Component, or Settings-storage contract changes are included.
- Verification: Build40 focused Chromium regression **7/7 PASS**, Build40 full Chromium regression **14/14 PASS**, core pure suites **85/85 PASS**, product JS syntax **28/28 PASS**, i18n **EN/KO 719/719** with exact key parity. Page/console errors **0** in browser regressions.

## v0.29.0 · Build 39 — 2026-09-29

- Rebuilt the Canvas right-click menu as a contextual command surface driven by the existing tool/command catalog instead of maintaining separate per-tool menu trees. Runtime order follows the approved grammar: return to Select, current/related commands, same tool-group commands, then other recommendations.
- Added command-context preference policy with safe defaults and user overrides. Each eligible command can use `Auto / Show / Hide` visibility and `Default / High / Normal / Low` priority without changing its group, mode, applicability, permission, or execution rules.
- Added a Settings sidebar. Existing preferences remain under **General**, while **Context Menu** provides Plan/CAD mode selectors and one-level collapsible groups that mirror the tool categories. Overrides are app-local preferences and never become PPRJ project data.
- Added reset-to-default behavior for Context Menu overrides. Defaults continue to follow PieniPlan updates unless the user has explicitly overridden a command.
- Tightened the right-click menu to intrinsic/content-fit width with command shortcut notes while preserving the existing Compact Ribbon and Canvas space.
- Cleaned up the Layer color popover lifecycle so its outside-click listener is removed immediately when the popover closes by color selection.
- No PLINE/P3, Polyline Modify, Curve Reconstruction, or Stage4 feature expansion is included in this build.
- Verification: Build39 focused Chromium regression **6/6 PASS**, Build39 full Chromium regression **14/14 PASS**, core pure suites **85/85 PASS**. Final static resource/i18n counts are recorded in the Build39 verification summary. Safari/Retina real-project feel remains a user-device check.

## v0.28.2 · Build 38 — 2026-09-29

- Reworked CAD object → Layer reveal using the browser’s actual rendered geometry instead of assuming a row offset. The selected Layer uses `scrollIntoView({block: "nearest"})`, then checks the real row/list `getBoundingClientRect()` values and applies only the minimum `scrollBy()` correction if Safari/other layout metrics still leave the row clipped.
- Added a brief Layer focus pulse after reveal so the user can immediately identify the exact selected-object Layer without changing the current Layer, visibility, or Region override.
- Clarified Compact Ribbon split buttons: tool groups have more space between them, a subtle group surface, and only a short internal divider between the main tool and chevron, avoiding the visual reading of `|▼ 벽|` as one combined control.
- Removed `공간 지정 / Space designation` from the CAD Architecture menu. Space remains a Plan semantic workflow; future CAD closed-area tools should use CAD-specific Region/Hatch/area concepts instead.
- Renamed the Select-menu command `도면 영역 / Drawing Region` to `도면 영역 지정 / Define Drawing Region` so the menu item reads as an action while the Inspector section remains the noun `도면 영역`.
- Verification: Build38 focused Chromium regression **4/4 PASS**, Build38 full Chromium regression **14/14 PASS**, Polyline **26/26**, GeometryQuery **13/13**, History **6/6**, Modify **7/7**, Command/Core **5/5**, P0 correctness **28/28**; page/console errors **0**. Safari/Retina real-project feel remains the final user-device check.

## v0.28.1 · Build 37 — 2026-09-29

- Fixed CAD Wall/Door/Window authoring visibility: activating any semantic architectural authoring tool now enables the Plan overlay before drawing, so newly created walls/openings remain visible and selectable instead of being created behind an off overlay.
- Unified CAD source Layer resolution across `cadLayer`, legacy `layer`, and `sourceLayer` for render visibility, Selection, Snap, Modify/lock policy, Layer focus, properties, layer rename/delete usage checks, DXF export, and recognition helpers.
- Updated CAD document context and Layer synthesis/visibility helpers so legacy source geometry no longer falls back to Layer 0 internally while the Inspector shows a different Layer.
- Preserved Build36 schema5/cadPolyline, Components, Region Layer overrides, Compact Ribbon, typography, and tool Context behavior. No PLINE/P3/Curve Reconstruction/Stage4 expansion is included.
- Verification: Build37 focused Chromium regression **3/3 PASS**, Build37 full Chromium regression **14/14 PASS**, core pure suites **85/85 PASS**, JS syntax PASS, local resources **63/63**, i18n **EN/KO 702/702**, page/console errors **0**. Safari/Retina remains the final hands-on check.

## v0.28.0 · Build 36 — 2026-09-29

- Integrated the reviewed Astra P1/P2 foundation into the Build35 source without replacing Build35 UI/Layer/Component work: persistent `cadPolyline`, PPRJ schema5 capability gating, stable owner/vertex/edge identity, derived analytic LINE/ARC cache, spatial indexing, and shared Render/Selection/Snap/GeometryQuery semantics.
- Preserved Build35 `ComponentInstance`, Layer scope/color/settings, File/View menus, and Starter Components while merging the Polyline path; project validation now recognizes both `component` and `cadPolyline`.
- Rebased UI text-size presets after real Safari review: Build35 **Small** is now the new **Default**, with denser **Small** and **Smaller** presets plus **Large**. Brand text remains stable while content-fit Ribbon/popover/context spacing tightens with smaller text.
- Fixed CAD object → Layer focus to use one layer resolver across native CAD objects, legacy source lines and `cadPolyline`; focus/auto-scroll never changes visibility, current Layer or Region override state.
- Changed CAD Wall/Door/Window activation to start the tool immediately like LINE instead of opening the CAD mapping modal from the tool button. Their active-tool Context strip remains visible while the tool is active.
- Kept PLINE authoring, Polyline TRIM/EXTEND/OFFSET/FILLET/BREAK/JOIN, Curve Reconstruction and Stage4 outside this build. Build36 establishes the shared owner/query foundation only.
- Verification: Astra/core pure suites **85/85 PASS**, Build36 focused Chromium regression **8/8 PASS**, Build35-descendant full Chromium regression **14/14 PASS**, page errors **0**, console errors **0**. Safari/Retina remains the final user-device feel check.

## v0.27.0 · Build 35 — 2026-09-28

- Added app-level **Text Size** presets (Small / Default / Large) without changing control, row, padding, or Inspector dimensions. The PieniPlan identity remains 17px and micro text does not drop below 12px.
- Reworked the CAD Layer manager to stay inside the 286px Inspector at every text-size preset: five columns, flexible ellipsized layer name, wrapped header actions, and no horizontal overflow.
- Replaced the separate Layer color column with a compact circular color indicator beside the layer name. Clicking it opens an anchored palette with common colors, recent colors, and a custom color picker; object Properties continue to own ByLayer/per-object overrides.
- Upgraded Drawing Region Layer visibility to three-state scope semantics: inherit global / force on / force off. Render, Selection, Snap and Modify policy use the same effective visibility, and the More menu can restore global inheritance.
- Simplified File/View popovers to content-fit width and cleaned File terminology: project Open/Save/Save As, Plan Import/Export, DXF Import/Export, without repeated format suffixes or ellipsis.
- Added the first **ComponentInstance** foundation for Plan and CAD: one-object insertion, selection, move/copy, 90° rotation, mirror, delete, snap, Properties, PPRJ round-trip and PPKG inclusion.
- Added 24 normalized Starter Components for common bathroom, kitchen, laundry and furniture use. Their source footprint/insertion references come from the CADdillo CC0 1.0 catalogue; provenance and normalization notes are recorded in `assets/components/ASSET_PROVENANCE.md`. The bundled symbols are PieniPlan redraws, not byte/vertex copies of CADdillo DXF files.
- Preserved Build34 TRIM/EXTEND hidden-layer behavior and CAD/Plan Space/Escape/⌘. keyboard grammar. Persistent `cadPolyline`, schema5, Curve Reconstruction and Stage4 remain deferred to the next Astra architecture gate.

## v0.26.2 · Build 34 — 2026-09-28

- Fixed CAD TRIM/EXTEND activation so hidden global or Region-local Layers remain hidden; only LINE may reveal the active drawing Layer when needed.
- Reduced the Build32/33 typography scale by one step for primary/control/body/secondary text while keeping the 17px PieniPlan identity and 12px micro metadata baseline.
- Added CAD Space-tap handling through the same accept path as Enter while preserving Space+drag Pan and Plan Mode's Space-to-Select behavior.
- Unified CAD cancellation routing: Esc still cancels the active command and returns to Select, and macOS gets `⌘.` as an auxiliary Cancel shortcut for Safari/full-screen use.
- Updated shortcut/help copy to match the actual Plan/CAD keyboard grammar.
- Preserved Build33 P0 correctness fixes, PPRJ schema4, PPKG schema1, Build32 layout, and the pending Polyline P1/P2 gate.

## v0.26.1 · Build 33 — 2026-09-28

- Reject future PPRJ schemas and unsupported persistent object types before installing a project.
- Preserve supported legacy 2D POLYLINE bulges; explicitly reject unsupported flags and planes.
- Correct signed CAD ARC exports and mirrored/negative-uniform INSERT arc transforms.
- Include closing Reference polyline edges in snaps, with local nearest fallback after discrete snaps.
- Enforce CAD Duplicate policy, translate ARC centers, and use atomic ChangeSet undo/redo.
- Invalidate TRIM/EXTEND previews immediately on geometry, layer, selection, and context changes.
- Preserve Build32 UI, Plan semantics, PPRJ schema4 and PPKG schema1. No persistent Polyline or Stage4 addition.

## v0.26.0 · Build 32 — 2026-09-28

- Refined the Compact Ribbon into anchored split buttons that show the current tool without duplicate group labels.
- Reworked Ribbon dropdowns into compact command menus anchored directly below their trigger.
- Added shared keyboard ownership so editable fields keep Enter/Escape instead of leaking them to CAD commands.
- Increased the global UI typography scale and reduced unnecessary nested padding in the Plan building/drawing hierarchy.
- Converted the CAD layer list into a labeled table with Show / Layer / Objects / Lock / Color / More columns; destructive/low-frequency actions moved under More.
- Removed redundant context headings and repeated CAD/Plan wording where the active tab/mode already provides that information.
- Simplified the floating tool HUD and CAD scope metadata so controls describe parameters/state instead of repeating the active tool or scope.

## v0.25.0 · Build 31 — 2026-09-28

- Plan의 `구획`을 **건물 → 도면 → 공간** 계층으로 확장했다. 건물과 도면은 각각 명시적인 순서를 가지며, 선택과 펼침/접힘은 서로 독립적으로 동작한다. 기존 프로젝트는 건물 정보가 없으면 기본 건물 아래로 호환 로드한다.
- Reference 제어를 별도 중첩 카드가 아니라 펼쳐진 도면 surface 안에 직접 통합했다.
- Plan/CAD가 동일한 **Compact Ribbon → Canvas + Inspector → Command/Status** 공간 문법을 사용하도록 정리했다. 작은 menu/popover는 내용에 맞는 compact width를 사용한다.
- Settings를 추가했다: 한국어/English, 새 프로젝트 기본 Metric/Imperial, System/Light/Dark/Black 테마, 별도 Recovery snapshot. Recovery는 원본 PPRJ를 자동 덮어쓰지 않는다.
- CAD 공통 GeometryQuery 기반을 추가해 Circle Crossing selection, 곡선/TEXT hit-test, LINE/CIRCLE/ARC 교점 Snap을 정밀화했다.
- CAD History는 가능한 명령부터 ChangeSet + inverse를 사용하고 복잡한 기존 경로는 snapshot fallback을 유지한다.
- TRIM/EXTEND/OFFSET/FILLET/BREAK/JOIN의 검증된 형상 범위를 추가했다. EXTEND는 commit 전에 실제 추가 구간을 ghost preview로 보여준다.
- Layer appearance fast-path와 다중 Properties mixed color 표시의 불필요한 경로를 정리했다.
- C2 CAD core와 UI 통합 후 core/static/runtime 회귀를 재검증했다. 일부 Modify 조합, Stage 4 Annotation/Sheet, 실제 Safari Recovery persistence 검증은 계속 진행 중이다.

## v0.24.0 · Build 30 — 2026-09-27
- Renamed the primary PieniPlan project file role to **PPRJ** (`.pprj`, `fileType=pieniplan-project`, schemaVersion 4). Legacy `.ppln` / `.pieniplan` projects remain readable; new portable project exports use `.pprj` and the UI labels project open/save/export explicitly as PPRJ.
- Added **PPKG (PieniPlan Plan Package)** for Plan-only semantic exchange. PPKG excludes raw CAD source and reference payloads, can preserve/override drawing disciplines, can be opened/imported, and supports multi-building/multi-discipline merge through the start-screen **Merge Plans** workflow. Duplicate drawing/object IDs are remapped safely during merge.
- Reframed Plan's top-level hierarchy as **Sections / 구획** rather than assuming one top-level item always equals one physical floor. New items use `+ 도면 추가 / + Add drawing`; explicit **Edit order** mode provides drag reordering and the stored drawing order is preserved in PPRJ/PPKG.
- Plan selection and disclosure are now independent. Selecting a drawing no longer auto-expands it. Collapsed drawing rows are compact, while disclosure uses a short slide/fade transition (with reduced-motion support) to reveal Reference controls and Space child cards.
- Integrated Reference visibility/opacity directly into the parent drawing card instead of rendering a nested Reference card. The expanded parent shows `참조 도면 · <name>` / `Reference · <name>`, View, eye, slider and editable percentage on the same hierarchy surface.
- Fixed the remaining Plan **Shift whole-wall drag** propagation problem: a moved wall remains rigid, its directly joined endpoint may adjust, but a second-step point-on-edge dependent elsewhere on the neighboring host is no longer dragged as collateral propagation. Completed Plan lines also clear selection/hover focus instead of staying highlighted after commit.
- Reworked the public GitHub README to be product-facing only: purpose, Plan/CAD capabilities, file flow and philosophy. Internal Build/Astra/test history remains in CHANGELOG and DEV-only continuity documents.
- Added a DEV-only file ecosystem contract for **PPRJ / PPKG / future FACL**. FACL is not implemented here: it is reserved for a future Facility Manager container that may embed a PPKG while keeping facility-operation data under Facility Manager ownership and future authentication/revision safeguards.
- Verification: Build30 smoke **76/76 PASS**, command/context/unit core **5/5 PASS**, non-vendor JavaScript syntax **15/15**, EN/KO parity **615/615**, and all **46** referenced local runtime resources resolved. The synthetic 104k harness completed. A real legacy Changui Hall `.ppln` fixture (104,563 objects / 3 drawings / 3 Regions / 3 References) loaded successfully in the Chromium harness and produced a schemaVersion 4 PPRJ payload without being bundled into the source package. Actual Safari/Retina interaction remains the user-device validation authority.

## v0.23.1 · Build 29 — 2026-09-27
- Integrated all five approved Astra B1 repairs from the real Changui Hall project audit without promoting the Astra candidate itself: Plan wall/opening derived lookup index, active-Floor-only Space refresh with correct Undo cache order, `cadMapping` history restore, duplicate-object-ID preflight before project state swap, and Known-dimension scaling of free-dimension `p1/p2`.
- Restored the approved Plan **Shift + whole-wall drag** contract. In Plan Mode, Shift is again a geometry-constraint key even when held before pointer-down; Ctrl/Cmd handles selection toggling instead. CAD Mode keeps its existing CAD selection modifier behavior.
- Rebuilt the Plan Floor inspector hierarchy. A Floor is now the parent card, and a collapsed Floor shows only its name and menu. Expanding it reveals that Floor's Reference Drawing control and nested Space child cards.
- Simplified Floor/Space rows to emphasize identity: larger names, no always-visible object/space counts, area or type metadata. Detailed actions remain available from each `…` menu / selection context.
- Removed the separate **References** tab from Plan Mode. Plan now exposes **Floors / Properties**; routine Reference visibility and opacity live inside the expanded Floor, while Reference-specific actions are available through the Floor/reference context.
- Reworded the per-Floor control as **Reference Drawing · <name>** with a compact **View** action, eye toggle, opacity slider and editable percentage. Reference controls disappear when the Floor is collapsed.
- Preserved Build28 calibration/reference behavior and Build27 CAD/Plan workload isolation. Verification: Build29 smoke **66/66 PASS**, command/context/unit core **5/5 PASS**, JavaScript syntax **15/15**, local runtime assets **23/23**, EN/KO parity **571/571**, and synthetic 104k performance harness completed. The synthetic first-edit/drag path still includes the known full-document history snapshot cost; actual Safari and the user's real Changui Hall project remain the final runtime validation.

## v0.23.0 · Build 28 — 2026-09-27
- Reworked Plan reference information architecture: every Floor now shows its linked CAD/DXF/image placements directly underneath with visibility, opacity slider and editable percentage. Per-placement opacity/visibility remains independent across Floors.
- Removed duplicate DXF layer checklists from Plan References. Linked CAD underlays now follow the authoritative CAD Full-drawing AND Region-local layer visibility; layer editing stays in CAD Mode.
- Added **Known dimension** uniform calibration for image/DXF tracing. Use a selected straight Plan segment or pick two reference points, enter the actual length, and optionally scale the current Floor Plan together around the first point. Other Floors and `managedAreaM2` are protected.
- Calibration Undo now restores reference transform through lightweight reference-view history without duplicating large DXF entity arrays into every history entry.
- Applied the approved PieniPlan blueprint icon to app header, start screen, About, favicon, Apple touch/PWA icons and GitHub README; added a 1280×640 GitHub Social Preview asset.
- PDF tracing remains a planned use of the same placement/calibration architecture, but Build28 does not expose PDF import until an actual renderer is integrated.
- Preserved Build27 Plan/CAD snap isolation and large-DXF underlay caching. Verification: Build28 smoke **64/64 PASS**, core **5/5 PASS**, JS syntax PASS, EN/KO parity **570/570**, synthetic 104k performance check PASS. Actual Safari/real-project UX validation remains user-device work.

## v0.22.1 · Build 27 — 2026-09-27
- Fixed the Build26 Plan Mode performance regression without undoing the CAD 104k gains: Plan and CAD now keep separate snap indexes, and CAD intersection work applies Context eligibility before pairwise intersection calculation.
- Prevented Plan pointer/drag paths from rebuilding or scanning dense CAD working sets every frame. Linked raw-CAD underlays reuse cached geometry/viewport rendering instead of repeatedly walking the full source drawing.
- Enlarged CAD Layer inspector typography, row height and hit targets. Replaced temporary `L` / `·` / glyph actions with consistent local Tabler-style eye/lock/lock-open/pencil/trash outline icons; long layer names ellipsize without pushing action controls.
- Added Plan-vs-massive-CAD snap regression coverage and kept CAD policy-before-intersection coverage. Build27 smoke **58/58 PASS**, command/context/unit core **5/5 PASS**, JS syntax PASS and synthetic 104k performance harness PASS. Actual Safari/user-project validation remained required.

## v0.22.0 · Build 26 — 2026-09-27
- Integrated the accepted Astra A1 command foundation into the Build25 application instead of treating A1 as an all-or-nothing patch. Command Registry/Session/typed-input parsing are adopted; transaction/session ownership was hardened before native command expansion.
- Native transactions now fail closed when no history recorder exists. Persistent commit and transient finalization are separated, and U/REDO no longer depend on recursively cancelling the Session that is executing them.
- Added CAD Document Context with by-ID lookup and revisions. Render/inspect/select/snap/modify are explicit purposes rather than one shared eligibility flag. Plan Overlay remains read-only from CAD; locked CAD layers remain visible/selectable but non-modifiable.
- Moved existing CAD selection onto a dedicated Selection owner while preserving click, Window/Crossing, replace/add/toggle behavior. Existing spatial Snap indexing is reused through Context/byId policy with endpoint/midpoint/center/intersection foundations.
- Added real CAD Layer definitions separate from visibility: create, rename, delete-unused, current layer, lock/unlock and selected-object layer reassignment. Existing Full drawing AND Region-local visibility remains unchanged.
- Added UnitService for canonical-mm Metric/Imperial parsing/formatting. Default experience stays Korean + Metric while the architecture treats Imperial as a first-class input/display system.
- `.ppln` advances to schemaVersion 3 and persists CAD Layer definitions, active CAD layer, unit system and future-ready `sheets: []`; schemaVersion 2 and legacy `.pieniplan` remain load-compatible. Multi-sheet UI is intentionally deferred.
- Added the first native reference command, `L / LINE`, using the new Session → Context/Precision → active Layer → transaction/history path. Locked active layers reject LINE safely; cancel leaves no object; Undo/Redo are regression-tested.
- Product scope decision: native DWG support is excluded. PieniPlan uses DXF for CAD interchange; PDF/output and multi-sheet publication remain later milestones. Reference embed-vs-link remains a future user-selectable policy, not silently changed in this build.
- Verification: Build26 smoke suite PASS, command/context/unit core tests **5/5 PASS**, and 100k synthetic performance check completed. Synthetic full-snapshot commit/Undo/Redo measured roughly **0.95 s / 1.29 s / 1.29 s**, confirming the JSON snapshot transaction remains migration-only until ChangeSet/inverse replaces it. Actual Safari and the user's real 104k drawing still require hands-on validation.

## v0.21.1 · Build 25 — 2026-09-27
- Bugfix-only pre-Astra baseline. No new CAD command/status-bar product grammar was finalized in this build.
- Removed the second topbar sliver at its actual root: the legacy hidden `fullExtentsBtn` proxy was being unhidden whenever source-DXF outliers existed. Clicking that blank control executed **All extents**, fitting distant outliers and making the main drawing appear to disappear. The proxy DOM/state/event path is removed; the explicit **View → All extents** and CAD context-menu action remain available.
- Aligned CAD bottom status controls and coordinates to a shared fixed 23 px baseline/height. GRID/SNAP/ORTHO/POLAR, AXIS/Zoom and X/Y/units now remain vertically aligned without redefining their final visual grammar.
- `BUILD25_SMOKE_TEST.py` passes **45/45**: Build24 regressions plus orphan Full-extents proxy removal and real layout-baseline checks for CAD status/coordinates. JS syntax and runtime asset checks remain clean.

## v0.21.0 · Build 24 — 2026-09-27
- Added hierarchical CAD layer visibility by Working Area: **Full drawing** is the parent gate and each Drawing Region keeps its own local layer visibility. Effective visibility is parent AND local; Region state is persisted in `.ppln`.
- Added Region-local **Turn all on / 모두 켜기** without overriding Full-drawing hidden layers. Parent-hidden layers remain visible in the list as dimmed/disabled inherited state instead of disappearing or losing their local preference.
- Fixed the top-left `CAD mapping` sliver at its root by removing the orphan hidden topbar proxy and moving the mapping action into an explicit CAD References card.
- Compacted the left tool rail to about 54 px on desktop while preserving tool icons and interaction targets.
- Replaced the static COMMAND alias board with a persistent Plan/CAD **Command Console** containing recent log/history, current prompt/status, always-visible input and autocomplete suggestions. CAD X/Y stays in the independent fixed-width far-right status area.
- Introduced the first CAD-core module boundaries after freezing and regression-testing the user-facing changes: CAD layer-visibility policy, Region transforms, command catalog/aliases and Command Console now live under `modules/` and are called from the application orchestrator through explicit APIs.
- `BUILD24_SMOKE_TEST.py` passes **43/43**: all Build23 regressions plus scoped-layer inheritance/persistence, layer scope UI, mapping-control placement, Command Console/autocomplete, compact rail and module-boundary loading. JS syntax passes for app/i18n/drawing-studio/worker/modules, EN/KO key parity is **529/529**, and local runtime asset references are complete.
- Real Safari/Retina feel, Changui Hall 104k-object persistence/performance and long-session Command Console ergonomics still require user-device validation.

## v0.20.0 · Build 23 — 2026-09-27
- Recovered Plan linked-CAD tracing controls by replacing the duplicate Palette inspector with **Floors / References / Properties**. References now exposes linked Region visibility, opacity and linked-layer visibility.
- Fixed stale inspector content when switching Plan/CAD modes; CAD References now consistently shows the opt-in Plan overlay plus external references only.
- Promoted CAD **Working Area** to a persistent inspector context above all CAD tabs. Full drawing/Region selection and working-set object count no longer share a cramped row with layer search.
- Unified the bottom HUD: COMMAND stays bottom-left in both modes, while CAD X/Y is reserved at the far right with right-aligned tabular numerals so changing coordinate width cannot reflow the HUD.
- Removed the small horizontal scrollbar around the Plan/CAD mode switch and enlarged Floor-tree disclosure triangles to roughly 170% of the previous visual size with a larger hit area.
- Added Region-scoped `RO / ROTATE`. A specific Drawing Region is required; the command snapshots its source-CAD working set, previews rotation with a temporary canvas transform, then commits geometry once. `H`, `V`, numeric absolute target angles and Shift 90° targeting are supported. Linked Plan semantic objects are intentionally not auto-rotated.
- Region bounds are updated to the rotated result's axis-aligned bounding box. This keeps the existing Region data model but can slightly expand the working set after rotation; real drawings should be checked near adjacent geometry.
- `BUILD23_SMOKE_TEST.py` passes **37/37** including Build21/22 regressions plus reference recovery, scope layout, HUD stability, disclosure size, Region-only rotate and topbar overflow. JS syntax checks pass for app/i18n/drawing-studio/worker.

## v0.19.0 · Build 22
- Added a CAD **Working Area** model. The original CAD geometry remains single-source; selecting a Drawing Region activates a cached working set for CAD rendering, selection/hit-testing, snap filtering, TR/EX cutter candidates and layer counts instead of treating every floor/region as simultaneously active.
- Plan → CAD now enters the active Floor's linked Drawing Region automatically. CAD can return to **Full drawing** at any time, and a Region `…` menu can activate **Edit this region only**.
- CAD Mode no longer draws Plan semantic geometry by default. **Plan overlay** is opt-in and, when enabled, is limited to the Floor linked to the active CAD Region.
- Plan Mode renders only the active Floor's linked CAD Region. Other floor-linked CAD references are excluded from the render/reference path; external references remain independent.
- CAD Reference inspector no longer lists internal Floor `linkedCadRegion` views as if they were duplicated external reference drawings.
- Added a revision/region CAD working-set cache and reused it in linked-region rendering so repeated render/hit workflows do not rebuild the active CAD subset on every pointer frame.
- Added CAD Mode TR destructive preview: hover shows the exact segment that will be removed in red with cut markers before click. Preview/cutter calculation respects the active working Region.
- Verified against the user-provided Changui Hall project data: 104,498 raw CAD objects total; 6F region bounds include 7,867 (7.53%) and 5F 11,204 (10.72%). These counts demonstrate the working-set reduction; real Safari frame-time/memory improvement still requires user runtime validation.
- Build 22 smoke, Build 10 and Build 11 regression suites pass; JS syntax passes; EN/KO i18n key parity is 504/504.

## v0.18.0 · Build 21
- Reworked Plan command activation so the typed command, active pointer command, and last-command repeat are separate states. `TR → EX` / `EX → TR` now tears down the previous command before the next click; command-input Enter no longer leaks to the global handler.
- Removed Plan Shift TR/EX inversion. In Plan Mode Shift is reserved for geometry constraints; CAD Mode keeps its existing temporary TRIM/EXTEND behavior.
- EXTEND now attaches only to the exact boundary intersected by the extension ray. It no longer performs a nearby-wall reattachment pass, and stale automatic coincident dependents at the extended endpoint are detached before the exact relation is created.
- Expanded Plan Shift geometry: drawing/endpoints evaluate GLOBAL 45° and connected/reference 45° candidates together; whole-line movement can lock to GLOBAL horizontal/vertical or connected-line parallel/perpendicular axes.
- Added Space Designation mode feedback and hover face preview so the prospective closed area is visible before click. Existing spaces are identified instead of duplicated.
- Refined direct door manipulation zones: the whole frame/opening span moves the door along its host; leaf/arc stroke proximity controls hinge/swing gestures; swing-sector interior remains selectable but does not flip on drag.
- Added semantic Fire Door and Fire Shutter elements. `FD`/`FS` are PieniPlan semantic markers only and are not presented as statutory symbols or fire-rating claims.
- Separated drawing-calculated area from managed area. Geometry updates do not overwrite managed area. FACMAP v0.2.0 documents that PieniPlan owns drawing area while FacilityManager owns authoritative managed/official area; legacy FACMAP v0.1 `areaM2` is treated as drawing area only.
- Added a compact persisted recent-edit log (up to 100 entries) to `.ppln` debug metadata to make command/EX/junction regressions easier to reproduce.
- Added Build 21 regression coverage for TR→EX state transitions, Plan Shift semantics, exact-boundary EX, stale dependent detachment, combined GLOBAL/REF angle candidates, Shift body-axis constraints, Space hover/HUD, door interaction zones, fire elements, managed-area migration and edit-log ring behavior.

## v0.17.0 · Build 20
- Fixed Space face detection at Plan-line interior crossings by using virtual topology nodes only for room/space analysis. Editing X-crossings remain non-junctions.
- Reduced false open-boundary warnings by excluding endpoints already touching another semantic boundary. Added a floating “Clear markers” action and Esc dismissal.
- Added collapsible Floor → Space trees and per-Space `…` management for rename, type, manual/calculated area, and delete.
- Separated geometry-calculated area from optional manual display area so scanned plans and facility-register values can coexist without changing Plan geometry.


## v0.16.0 · Build 19 — 2026-09-26

- Space identity를 면적 중심에서 **이름 + stable UUID + 공간 유형** 중심으로 바꿨습니다. 새 공간은 층별 `공간 1`, `공간 2`(영문 UI는 `Space N`)로 생성되고 면적은 secondary value로 표시합니다.
- 활성 Floor 아래에 Space child tree를 추가했습니다. 공간 row에서 선택을 동기화하고 double-click inline rename을 지원하며, Properties에서 이름과 `미지정/강의실/사무실/복도/화장실/계단실/창고/공용공간/기계실/기타` 유형을 편집할 수 있습니다. 사용자가 이름/유형을 편집한 recognized Space는 재인식 ownership에서 detach되어 보호됩니다.
- selected Space는 stronger fill과 padded name chip으로 강조합니다. Hinged Door는 leaf/arc뿐 아니라 **개폐 부채꼴 내부 전체**를 selection hit area로 사용합니다.
- Door의 `hinge`와 world-relative `swingSide`를 분리했습니다. host-tangent hinge gesture는 현재 opening side를 보존한 채 hinge만 반전하고, host-normal gesture만 opening side를 반전합니다. 일반 `양개 여닫이문`은 두 leaf가 같은 wall side로 열리며, `양방향 여닫이문`과 `양개 양방향 여닫이문`을 추가해 양쪽 swing을 표시합니다.
- portable project 기본 확장자를 **`.ppln`**으로 줄였습니다. 기존 `.pieniplan` 파일은 계속 열 수 있고 새 portable download는 `.ppln`으로 생성합니다.
- `프로젝트 저장` 경로를 다시 정리해 **새 파일 picker/download를 호출하지 않도록** 했습니다. 이미 writable handle로 연 프로젝트만 같은 파일을 갱신하고, 그 외(Safari 포함)는 IndexedDB browser-local storage에 저장합니다. portable 파일 다운로드는 별도 메뉴 action에서만 수행합니다.
- 실제 Safari 저장 persistence UX, 실제 6F 클릭 위치에서 gap diagnostic의 우선순위, 복잡한 곡선/다중 문 geometry의 selection 감각은 실사용 확인이 계속 필요합니다.

## v0.15.0 · Build 18 — 2026-09-26

- Build 17의 persistent junction을 **Endpoint↔Endpoint node**와 **Endpoint↔Segment Point-on-Edge constraint**로 분리했습니다. 중간 접합은 host의 저장된 `t` 비율에 매달리지 않고, host가 이동·연장·축소·회전할 때 branch의 기존 방향을 가능한 한 유지하는 새 교점을 계산합니다. pure interior X crossing은 계속 자동 연결하지 않습니다.
- Plan Mode `TR`에 destructive preview를 추가했습니다. hover한 위치에서 실제 삭제될 segment만 빨간색·굵은 반투명 overlay로 표시하고 cut point를 함께 보여준 뒤 클릭 시 확정합니다. `Esc`는 취소하며 Shift로 임시 Extend를 사용하는 동안에는 빨간 삭제 preview를 숨깁니다.
- Plan tool rail을 **선택 / 그리기 / 요소 / 수정** 4그룹으로 정리했습니다. `거리(DI)`는 선택으로 이동했고, 수정 그룹은 `이동(M) / 복사(CO) / 잘라내기(TR) / 연장(EX) / 삭제(E)`를 포함합니다.
- Plan Mode에서 배경 CAD/reference 스냅을 기본 비활성으로 바꿨습니다. `Ctrl`을 누르는 동안에만 reference endpoint/midpoint/intersection을 스냅 후보로 허용하고 별도 `REF` marker로 구분합니다. `Shift`는 기존 각도 제약 역할을 유지하며 `Ctrl+Shift` 조합도 지원합니다. macOS의 Ctrl-click context menu는 해당 편집 gesture 중 억제합니다.
- Move/Copy는 Plan semantic 객체에 직접 적용되며 Copy는 recognition ownership metadata를 제거해 새 user-created 객체로 취급합니다. Door/Window copy는 host 위 center 이동 문법을 사용합니다.
- Build 18 smoke에서 4-group rail, M/CO/DI command routing, Point-on-Edge 방향 보존/비율 비고정, TR preview interval, Ctrl-only reference midpoint/intersection snap을 검증했습니다. Build 10/11은 원본 회귀 PASS, Build 12/14/15/16/17은 이후 제품 계약에 의해 폐기된 Version/Plan primitive/rail 기대값만 갱신한 supersession-aware 회귀에서 나머지 기능이 PASS했습니다. JS syntax와 EN/KO key parity도 확인했습니다.

## v0.14.0 · Build 17 — 2026-09-26

- Plan Mode의 사용자 모델을 `Line`과 `Wall` 두 종류에서 **하나의 semantic `선` 경계 모델**로 통합했습니다. `L` 명령과 왼쪽 선 도구가 같은 Plan boundary를 생성하며, 기존 room/opening/topology/DXF 호환을 위해 내부 저장은 wall-compatible semantic object를 사용합니다. 구형 Plan `type: line` 객체는 로드 시 semantic boundary로 보수적으로 마이그레이션합니다.
- 기존 수동 곡선 작성 기능을 잃지 않도록 **그리기 그룹의 `곡선`**으로 유지했습니다. Plan UI에서는 `벽`이라는 별도 그리기 객체를 노출하지 않습니다.
- 왼쪽 Plan tool rail의 `건축/벽` 성격 그룹을 **`요소`**로 정리했습니다. 문·창·공간 지정이 이 그룹에 들어가고, 문은 여닫이/양개/미닫이/양개 미닫이/포켓 종류를 같은 그룹형 선택에서 사용합니다.
- 자동 인식이나 수동 작성으로 만들어진 직선 Plan 경계의 L/T 접합을 **persistent Junction attachment**로 보강했습니다. 단순히 좌표만 일치시키지 않고 연결 관계를 남기며, 공유 corner endpoint를 끌거나 연결된 선을 이동할 때 이웃 선의 공유 endpoint가 함께 따라가 접합이 쉽게 벌어지지 않습니다. T branch의 point-on-line 관계도 host 위를 유지합니다.
- Plan Mode `Shift` 문법을 정리했습니다. 기존 직선 endpoint를 Shift+drag하면 원래 선 각도를 정확히 유지한 채 길이만 바뀌고, 기존 선에서 새 선을 시작하면 그 선의 접선 방향을 기준으로 45° 단위에 스냅합니다. 독립 새 선은 Base Axis 기준 45° 단위를 사용합니다. CAD Mode의 기존 Shift/ORTHO 문법은 유지합니다.
- 기존 top Context Bar를 제거하고 캔버스 **왼쪽 위 Floating Context HUD**로 이동했습니다. `L` 등 도구를 시작/종료해도 workspace row나 canvas 높이가 바뀌지 않아 도면과 pointer 위치가 레이아웃 reflow로 흔들리지 않습니다.
- 문 직접 조작을 wall-local/line-local 축 기준으로 정리했습니다. 선택한 문의 **가운데 점 drag = host 선을 따라 위치 이동**, 여닫이문 몸체를 host 선에 수직으로 drag = 열림 방향 반전, host 선을 따라 drag = 경첩 방향 반전입니다. 미닫이문은 선 방향 gesture로 이동 방향을 반전합니다.
- 오른쪽 Plan 속성에서는 내부 wall-compatible 저장 형식을 그대로 노출하지 않고 사용자에게 `선`/`선 종류`로 표시합니다.
- Build 17 smoke에서 floating HUD 무 reflow, semantic line 생성, legacy line migration, persistent junction parent/child follow와 joined-line body move, Shift local 45° snap/endpoint angle lock, door direct gesture, 곡선 도구 접근을 검증했습니다. Build 10/11 및 Build 12(새 semantic-line 계약으로 기대값 갱신), Build 14/15/16 회귀도 통과했습니다.

## v0.13.2 · Build 16 — 2026-09-26

- Plan Mode의 얇은 semantic wall 중심선이 접합점에서 실제 endpoint보다 반 두께만큼 더 그려지던 시각적 overlap을 제거했습니다. 화면에 보이는 선 끝과 실제 wall geometry/selection handle이 일치합니다.
- Plan wall hit-test가 semantic wall thickness까지 선택 범위로 사용하던 문제를 수정해, 보이는 중심선 기준의 일정한 화면 픽셀 tolerance로 선택합니다. 두꺼운 wall 데이터 때문에 멀리 떨어진 위치에서 다른 벽이 잡히는 현상을 줄였습니다.
- pointer 좌표를 canvas CSS 좌표로 변환할 때 실제 `getBoundingClientRect()`와 backing-canvas CSS 크기의 비율을 보정하고, Canvas host에 `ResizeObserver`를 추가했습니다. Retina/browser zoom/inspector·context 레이아웃 변화 후에도 render/hit/snap 좌표가 같은 변환을 사용합니다.
- Architectural cleanup 마지막에 exact endpoint junction pass를 추가해 가까운 L/T terminal endpoint를 실제 line-line intersection으로 한 번 더 정규화합니다. Pure interior X crossing은 계속 자동 분절하지 않습니다.
- 연결된 wall 여부 판단은 같은 Floor의 wall만 사용하도록 제한해 다른 층 semantic geometry가 Plan join 표현에 영향을 주지 않게 했습니다.
- DEV/GitHub ZIP 생성 시 디렉터리 `755`, 일반 파일 `644` 권한을 명시해 macOS Finder에서 하위 폴더가 권한 오류로 열리지 않던 패키징 회귀를 방지합니다.

## v0.13.1 · Build 15 — 2026-09-26

- **DXF 내보내기 저장 UX**를 수정했습니다. `showSaveFilePicker`를 지원하는 브라우저에서는 운영체제의 Save As 창으로 위치와 파일명을 직접 선택하고, 미지원 브라우저에서는 PieniPlan 자체 filename dialog에서 이름을 먼저 확인한 뒤 브라우저 다운로드 위치를 사용한다는 점을 명확히 안내합니다. 전체 DXF와 Drawing Region DXF가 같은 흐름을 사용합니다.
- DXF 내보내기는 프로젝트 저장과 별개 동작으로 정리해 export 자체가 project dirty state를 임의로 clean 처리하지 않게 했습니다.
- **재인식 의미를 additive update에서 automatic-recognition-layer rebuild로 변경**했습니다. 현재 Region의 자동 인식 Wall/Door/Space/Stair를 현재 체크 옵션 기준으로 교체하며, 체크 해제한 종류의 이전 자동 인식 객체는 제거됩니다.
- 자동 인식 객체에 baseline signature/source metadata를 기록해 **사용자가 직접 만든 객체나 인식 후 수동 수정한 객체는 재인식 시 보존**합니다. legacy recognized Wall/Door도 기존 recognition history/source IDs와 비교해 가능한 범위에서 보호합니다. 복제한 객체는 recognition-owned metadata를 제거합니다.
- 재인식 창은 해당 Region에서 마지막으로 적용한 Wall/Room/Door/Stair 체크 상태를 기억하고, 설명 문구도 “선택한 자동 인식 레이어를 다시 생성하며 직접 작업은 유지”하는 의미로 변경했습니다.
- architectural cleanup 마지막 단계에 **endpoint gap healing**을 추가했습니다. L/T endpoint를 실제 교점으로 제한적으로 snap/extend하고, 작은 collinear gap을 연결한 뒤 Junction Solver/overrun trim을 다시 수행합니다. pure interior X crossing은 계속 자동 split하지 않습니다.
- 시작 화면 마지막 줄에 `PieniPlan v0.13.1 · Build 15`를 표시해 실행 중인 빌드를 바로 확인할 수 있게 했습니다.
- Build 10~12 회귀, Build 14 회귀, Build 15 smoke, JS syntax, i18n EN/KO 446/446 parity를 통과했습니다. 실제 대형 도면에서 junction/recognition의 시각적 정확도와 native Save As/fallback 브라우저별 동작은 사용자 실기 확인이 남아 있습니다.

## v0.13.0 · Build 14 — 2026-09-25

- 프로젝트 `저장`과 portable file `다운로드`를 분리했습니다. File System Access 지원 브라우저는 기존처럼 같은 `.pieniplan` 파일을 갱신하고, 미지원 브라우저는 자동 다운로드하지 않고 IndexedDB 기반 browser-local project storage에 저장합니다. File 메뉴에 **프로젝트 파일 다운로드**를 별도 제공했습니다.
- CAD/Plan 공통 Command 문법을 보강했습니다. 캔버스에 포커스가 있어도 명령을 입력해 Enter로 실행할 수 있고, 아무 명령도 입력하지 않은 상태에서 **Enter는 마지막 명령을 반복**합니다.
- Plan Command feedback 위치를 command input 자체에 anchor하도록 수정해 울트라와이드/대형 모니터에서도 메시지가 오른쪽 아래로 떠버리지 않게 했습니다.
- Floor와 CAD Drawing Region의 관계를 **1 Floor ↔ 1 Region**으로 강제하는 isolation/migration을 추가했습니다. 다른 Region을 Plan으로 열거나 재인식할 때 현재 Floor에 결과를 누적하지 않고 대응 Floor를 재사용하거나 새로 만듭니다.
- architectural recognition에 **Junction Solver**를 추가했습니다. L-corner와 T-junction의 wall endpoint를 실제 교점까지 정규화하고 host wall은 유지하며 branch만 붙입니다. pure interior X crossing은 기존 결정대로 자동 분절하지 않습니다.
- DXF에 실제 ARC entity가 없고 LINE chain으로 분해된 문 여닫이 호를 보수적으로 복원하는 **segmented door swing recognition**을 추가했습니다.
- Build 10~12 회귀 smoke test와 Build 14 command/status, junction solver, segmented door, 실제 Floor/Region migration smoke test를 모두 통과했습니다. JS syntax와 i18n EN/KO 439/439 parity도 확인했습니다.

## v0.12.0 · Build 13 — 2026-09-25

- `.pieniplan` 저장을 브라우저 다운로드와 분리했습니다. File System Access를 지원하는 브라우저에서는 처음 선택한 프로젝트 파일 핸들을 유지해 이후 `Ctrl/Cmd+S`가 같은 파일을 직접 갱신하며, 지원하지 않는 브라우저에서만 다운로드 저장으로 대체합니다.
- Command의 단독 `S`를 저장 명령으로 사용하지 않고 CAD 문법의 STRETCH 용도로 예약했습니다. STRETCH는 아직 미구현이며 저장은 `Ctrl/Cmd+S`를 사용합니다.
- Wall recognition 후처리에 **Plan Geometry Cleanup**을 추가했습니다. 짧게 교차점을 지나친 wall tail은 다음 유효 접합이 없고 길이/비율 조건을 통과할 때만 교차점까지 Trim합니다. 여러 교차를 통과해 다음 벽까지 연결되는 wall은 중간 교차에서 끊지 않습니다.
- 이미 신뢰도 높은 Wall의 한쪽 CAD edge가 짧게 더 이어지는 경우 기존 wall axis/thickness를 사용해 누락된 짧은 run을 제한적으로 복원합니다. 무제한 single-line wall 생성은 하지 않습니다.
- Re-recognition에서 기존 `recognizedFromCad` Wall의 source IDs와 과거 recognition signature를 대조합니다. 마지막 인식 이후 geometry가 바뀌지 않은 자동 인식 Wall만 새 결과로 갱신하고, 사용자가 수정한 Wall은 덮어쓰지 않습니다.
- Drawing Region 이름이 `6F`, `６Ｆ`, `6층`, `지하 2층`처럼 명확하면 처음 Floor와 연결할 때 층 이름을 자동으로 이어받습니다. 기존 단일 `1F` 프로젝트가 `６Ｆ` 같은 명확한 Region에 연결되어 있으면 로드 시 기본 이름만 보수적으로 보정합니다.

## v0.11.0 · Build 12 — 2026-09-20

- 상단 아래에 남아 있던 불필요한 overflow/scroll 흔적과 항상 표시되던 Context Bar를 정리하고, 실제 입력 맥락이 필요한 도구에서만 Context Bar가 나타나게 했습니다.
- 기존 페이지 하단 Command/좌표/GRID/SNAP/ORTHO/POLAR 상태줄을 제거하고 캔버스 하단의 **한 줄 compact HUD**로 통합했습니다. Command 입력은 기본적으로 짧게 유지되고 포커스 시 확장됩니다.
- Plan Mode에서는 CAD 전용 좌표/GRID/SNAP/ORTHO/POLAR 상태를 숨기되 Command 입력은 유지합니다. `L`, `TR`, `EX`, `E`, `DI`, Undo/Redo를 Plan 의미 객체에 적용할 수 있습니다.
- Plan TRIM/EXTEND가 현재 층의 직선 Wall/Line을 편집하며 raw DXF는 변경하지 않도록 분리했습니다. Wall trim 시 연결된 opening/dimension 관계도 가능한 범위에서 재매핑합니다.
- Plan drag Window/Crossing 다중 선택이 실제로 Plan Mode에서도 시작되도록 누락된 입력 경로를 수정했습니다.
- 공간 topology에서 T자/끝점 접합은 분기점으로 사용하되, 단순 interior X crossing은 방 경계를 불필요하게 분절하지 않도록 Plan 공간 검출 규칙을 보완했습니다.
- Plan Mode의 hover/selection/render가 거대한 CAD 원본 배열을 반복 순회하지 않도록 active-floor Plan object cache를 추가하고, linked CAD reference는 Path2D 기반 render cache를 재사용하도록 최적화했습니다.
- `층`의 `…` 메뉴에서 브라우저 `prompt()`를 제거하고 PieniPlan 내부 메뉴 + inline 이름 변경 + 별도 삭제 확인 UI로 통일했습니다.
- 왼쪽 도구막대를 선택/그리기/건축/수정/측정 그룹으로 고밀도 재구성했습니다. 일반 클릭은 그룹의 마지막 사용 도구를 재실행하고, 길게 누르기·우클릭·모서리 표시는 전체 그룹을 엽니다.

## v0.10.0 · Build 11 — 2026-09-20

- 상단바를 PieniPlan 홈, `Plan Mode | CAD Mode`, 중앙 문서명/변경 표시, Undo/Redo/View/File/Settings 아이콘 구조로 재편했습니다.
- View에는 화면 맞춤/전체 요소 보기만 남기고, File에는 새 도면/프로젝트 열기/프로젝트 저장/DXF 열기/DXF 내보내기를 정리했습니다.
- Settings에서 Light/Dark/Black을 즉시 바꿀 수 있게 하고, 별도 정식 사용 안내와 About 창을 추가했습니다.
- Plan Mode의 역할을 `CAD 표현 복제`가 아닌 **층별 semantic floor-plan model**로 명확히 하고 `층 / 팔레트 / 속성` inspector를 추가했습니다.
- `.pieniplan` schemaVersion 2에 floors/activeFloorId를 저장하며 기존 프로젝트는 기본 1F로 호환 로드합니다.
- 각 Plan semantic object를 active floor에 귀속시키고, Plan 표시/선택을 현재 층으로 제한했습니다.
- Plan Wall은 semantic thickness를 유지하면서 화면에서는 일정한 선 굵기로 표시하고, Stair는 복잡한 tread 반복 대신 semantic bounds + label로 단순화했습니다.
- Plan Mode에서도 기존 Window/Crossing 드래그 다중 선택을 current-floor 의미 객체에 적용했습니다.
- 연결된 짧은 LINE chain이 원호에 안정적으로 맞는 경우 하나의 Arc Wall 후보로 복원하는 보수적 segmented-curve recognition을 추가했습니다.
- current floor와 Drawing Region을 연결하고 `재인식`/`CAD에서 편집` 흐름을 추가했습니다. 재인식은 기존 Plan 사용자 작업을 자동 삭제하지 않는 preview 기반 foundation입니다.
- 실제 source/editable CAD로 단순 복귀할 때 Plan→CAD mapping dialog가 뜨지 않도록 전환 조건을 수정했습니다.
- Plan reference의 작은 DXF text는 최소 읽기 크기를 적용하고 CAD Mode는 true world-scale text + LOD를 유지합니다.
- A4/A3 page canvas는 Plan editing model에서 제외하고 향후 FacilityManager/print layout 책임으로 남겼습니다.
- Build 10 회귀 테스트와 Build 11 topbar/floor/segmented-curve/Plan-visual regression을 통과했습니다.

## v0.9.0 · Build 10 — 2026-09-20

- `.pieniplan` 프로젝트 저장/열기를 추가해 현재 CAD/Plan 객체, 레이어 표시 상태, Drawing Region, 기준축/제약, 인식 이력과 원본 DXF 식별 정보를 함께 보관할 수 있게 했습니다.
- DXF TEXT/MTEXT/Attribute를 도면 좌표계 크기로 렌더링하고 극저배율에서는 LOD로 숨겨 전체 도면 축소 시 텍스트가 겹치는 문제를 줄였습니다.
- CAD 객체 선택 시 해당 레이어가 검색 필터 밖에 있더라도 Layers 내부 목록에서 선택 행을 확실히 표시하며, 바깥 페이지/캔버스는 스크롤하지 않도록 보강했습니다.
- Layers와 Drawing Regions 사이에 높이 조절 Splitter를 추가하고 비율 저장, 키보드 조절, 더블클릭 초기화를 지원합니다.
- `L / LINE`을 첫점 → Preview → 둘째점 즉시 생성 → 연속 그리기 → Enter/Esc 종료의 CAD 문법으로 수정했습니다. 숨겨진 활성 레이어는 그리기 시작 시 자동 표시합니다.
- `TR / TRIM`, `EX / EXTEND`를 추가하고 작업 중 Shift로 반대 기능을 임시 사용할 수 있게 했습니다.
- Shift를 누르는 동안 ORTHO 상태를 임시 반전하고 `F10 POLAR`를 Base Axis 기준 45° 추적에 연결했습니다.
- Plan Tools 벽을 직선 벽 / 곡선 벽(Arc Wall)으로 확장하고 곡선 벽의 반지름·호 길이 편집과 곡선 벽 부착 문/창을 지원합니다.
- Plan Tools 문 종류를 일반 여닫이문, 양개 여닫이문, 슬라이딩문, 양개 슬라이딩문, 포켓 도어로 확장하고 각 타입의 Plan/DXF 표현을 추가했습니다.
- 계단 semantic 객체와 CAD 계단 후보 인식 기반을 추가했습니다.
- CAD→Plan 인식을 단순 평행선 쌍 생성 방식에서 **건축 구조 인식**으로 재설계했습니다. 여러 제도선을 Wall Band로 묶고, 반복 벽 두께/주 방향/작은 문 간격/코너를 통합하며, 계단 반복선을 분리하고, 방 face를 이용해 구조를 검증합니다.
- 인식 후보는 적용 전까지 lightweight Preview로만 유지하며, 병합 후에도 후보가 과도하면 semantic Wall 대량 생성을 막는 안전장치를 추가했습니다.
- 곡선 CAD 원호 쌍에서 Arc Wall 후보를 만들고, 여닫이문 ARC를 문 후보로 분리합니다.
- 3~4중 평행선 벽, 문 간격, 네 개 연속 방, 큰 방, 계단 반복선, 곡선 벽을 포함한 synthetic 건축 도면 회귀 테스트에서 81개 선/7개 원호를 10개 벽 후보(직선 9 + 곡선 1), 6개 공간 후보, 4개 문 후보, 1개 계단 후보로 단순화하는 것을 확인했습니다.
- 좁은 Viewer-only 레이아웃의 grid-row 회귀를 수정해 캔버스가 전체 남은 높이를 사용하도록 했습니다.
- GitHub Ready 패키징 전에 HTML/CSS/Worker가 참조하는 로컬 runtime asset 존재 여부를 검사하도록 검증 절차를 강화했습니다.

## v0.8.0 · Build 9 — 2026-09-20

- CAD 레이어와 도면 영역을 서로 독립된 관리 영역으로 재구성했습니다.
- 도면 영역을 한 줄 compact row로 표시하고 이름 변경, 화면 맞춤, Plan Tools 연계, 영역 DXF 내보내기, 삭제를 `…` 메뉴로 정리했습니다.
- 도면 영역 지정은 CAD `선택` 도구군의 정식 도구로 유지하고 패널에서도 빠르게 진입할 수 있게 했습니다.
- 선택 도구일 때 의미 없이 차지하던 Context Bar를 숨기고 실제 입력/안내가 필요한 도구에서만 표시합니다.
- `CAD 표현` 설정은 Layers 패널에서 제거하고 CAD 상단 작업 영역으로 이동했습니다. Plan semantic object가 있을 때만 노출합니다.
- 도면 영역의 현재 표시 CAD 선에서 평행선 쌍을 찾아 Plan Wall 후보를 만드는 `벽 자동 인식` preview/apply 흐름을 추가했습니다.
- 자동 인식은 현재 표시 레이어와 지정 영역만 사용하며, 적용 전 실제 벽 두께 형태로 후보를 미리 보여줍니다.
- GitHub README는 한국어 사용자 문서로 유지하며 현재 가능한 기능과 간단한 사용법 중심으로 갱신했습니다.

## v0.7.0 · Build 8 — 2026-09-20

- Plan Tools 왼쪽에 정식 `제약` 도구군 추가
- Shift 다중선택 후 Wall 간 평행/직각 관계 적용
- Constraint-first 흐름과 endpoint→endpoint / endpoint→line 일치 지정
- Properties를 적용된 제약 목록 + 개별 해제 중심으로 정리
- Wall 길이/각도 숫자 입력을 지속되는 dimensional constraint로 변경
- numeric 입력으로 새 Wall을 만들 때 명시된 길이/각도 constraint 유지
- 평행/직각 적용 시 불필요한 180° 방향 반전 방지
- endpoint / resize / move / dimension offset cursor affordance 보강


## v0.6.0 · Build 7 — 2026-09-20

Constraint / selection / large-layer UX milestone.

- separated transient SNAP placement from persistent wall constraints
- added directly editable on-canvas wall length/angle, opening width and associated-dimension values
- added Constraint v1: horizontal, vertical, axis-parallel, axis-perpendicular, fixed angle, fixed length and position Fix
- added explicit endpoint coincidence / point-on-line wall relationships and kept constrained endpoints attached during drag
- added user-defined wall Base Axis and made ORTHO / axis-relative constraints follow it
- added selected-wall constraint hints and conflict confirmation before breaking fixed angle/length/position constraints
- expanded Undo/Redo snapshots to include constraints/base-axis and CAD layer visibility state
- added CAD left→right Window selection and right→left Crossing selection with live candidate preview, Shift-add, Ctrl/Cmd-toggle and Esc-clear
- made layer hide / isolate / restore undoable
- fixed selected-layer reveal so it scrolls only the layer list instead of the outer workspace/page
- made the CAD Layers panel independently scrollable, searchable and compact for large layer counts
- preserved Drawing Region controls below the layer list
- fixed direct numeric double-click so the first click does not clear the selected object before the editor opens

## v0.5.0 · Build 6 — 2026-09-20

Plan interaction and CAD → Plan linkage milestone.

- added README quick-launch and repository links
- improved door/window resize discoverability with larger opening handles and live width labels
- added door swing flipping by perpendicular drag while keeping explicit hinge/swing flip actions
- added object-specific Plan right-click menus
- added visible wall endpoint/wall-segment snapping for Plan wall drawing/editing
- added attachable T-junction wall relationships; attached branches follow parent-wall movement and can be detached/re-attached
- added quick `Space` → Select in Plan Tools while preserving hold-Space + drag Pan
- added F3 SNAP / F7 GRID / F8 ORTHO to the shared shortcut registry and delayed tooltips
- renamed Space to **Define Space / 공간 지정** and added closed semantic-wall space recognition with stable IDs
- made Plan dimensions associative with their source wall
- highlighted the selected CAD object's layer and added quick hide/isolate/show-in-Layers actions
- added context-sensitive CAD right-click menus
- added **Drawing Regions**: name a rectangular CAD area, fit to it, export it as DXF, or open it in Plan Tools as a linked vector reference
- linked Drawing Region references preserve their visible-layer snapshot until explicitly refreshed
- kept narrow/mobile workspaces viewer-only

## v0.4.0 · Build 5 — 2026-09-20

Direct-manipulation and real-DXF reliability milestone.

- changed CAD Tools empty-state actions to purpose-driven **Draw new / Edit existing DXF**
- added beginner-oriented direct manipulation for Plan walls, doors, windows and dimensions
- added conventional door leaf + 90° swing arc and hinge/swing flip controls
- cut wall display around door/window openings and improved connected thick-wall joins
- upgraded dimensions with witness/extension lines, dimension line, ticks and editable offset
- made wall/line Length and Angle editable from Properties
- added separate hover / selection / drag states and meaningful object handles
- added main-drawing smart Fit for DXFs with detected distant outlier entities, plus **All extents**
- added object endpoint spatial indexing for large editable DXFs
- added document/source status and Modified state; unload warning now follows actual dirty state
- aligned themes with House Light / Dark / Black(OLED) palette direction
- added Black(OLED) appearance mode
- replaced the previous Font Awesome subset with a local Tabler Icons outline subset
- added viewer-only behavior for very narrow/mobile workspaces with pan/zoom
- kept browser Back/Forward navigation separate from drawing Undo/Redo

## v0.3.1 · Build 4 — 2026-09-15

- connected PieniPlan navigation to browser History API
- added in-app Back and Home controls
- returning Home preserves the current in-memory drawing
- added Continue current drawing on the start screen
- added System / Light / Dark appearance selection
- kept drawing Undo/Redo separate from navigation Back/Forward

## v0.3.0 · Build 3 — 2026-09-15

- added a start screen with Plan Tools and CAD Tools as two entry paths into the same drawing
- kept one shared mm coordinate system and canvas across both tool sets
- added Plan wall / door / window workflow with exact dimensions
- added first-time Plan → CAD representation mapping
- added editable DXF opening for common basic entities
- added CAD command input with a small supported familiar alias set
- added basic shared-drawing DXF export
- kept DXF/image reference tracing and calibration

## v0.2.0 · Build 2 — 2026-09-14

- fixed scale-calibration dialog appearing on first launch
- added Korean/English localization
- kept GRID / SNAP / ORTHO / DXF as intentional CAD terms
- replaced improvised Unicode glyphs with a temporary SVG icon set
- added selective delayed tooltips
- removed unvalidated arbitrary single-letter tool shortcuts

## v0.1.0 · Build 1 — 2026-09-14

- first executable workspace baseline
- DXF/image references and calibration
- real-world mm coordinates
- Line / Wall / Distance / Select / Delete
- numeric Length / Angle / Wall Thickness input
- GRID / SNAP / ORTHO and CAD-style navigation

## v0.54.0 · Build 75 — DWG2DXF DXF Handoff receiver (2026-10-14)
- Same-origin IndexedDB / UUID v4 / `dxfHandoff` query parameter 기반 외부 DXF 수신부 추가. 사용자 선택 전 기존 문서 변경 금지.
- Build74 파일 선택 UI 재사용: **CAD 편집 / 참조 추가** 의도 선택, 취소/실패시 재시도 가능한 데이터 보존.
- 기존 DXF 편집 Import 및 DXF 참조 Import 경로 그대로 사용, 검증 주의 메시지, 실제 Import 성공 시 cleanup.
- PPRJ schema7 유지. DWG2DXF 송신부는 별도 개발 요청/프로토콜 명세로 전달; 실제 양 앱 간 통합/사파리 검증은 미완료 (CONDITIONAL).
## v0.73.0 · Build100 (2026-11-03)

- Extend layer transparency filters, inverse display and nested group editing with guarded layer-list drag and one-action Apply/Undo.
- Add SETBYLAYER selection, supported property masks and persistent settings while preserving shared block definitions and protected objects.
- Preserve native indexed/true-color identity, ByLayer/ByBlock inheritance and POINT output across canvas, SVG, PDF, main-thread and Worker DXF paths.
- Improve quantity input, finite coordinate validation, repeated function-key handling and circle radius/diameter input transitions.
- Add primary dimension number/fraction formats and sparse current precision, fraction, angular, fitting and jog-angle overrides; retain unsupported native source values without changing existing owners.
- Add TEXTEDIT/TEDIT/DDEDIT content editing with Single/Multiple mode, command-owned Undo and guarded document history.
- Allow two-point distance acquisition for OFFSET, FILLET radius and CHAMFER distance prompts, with transient reference guides and existing snap/UCS behavior.

## v0.74.0 · Build101 (2026-11-07)

- Add independent dated Plan drawings under buildings and physical floors, semantic layer groups, selective inheritance and protected history.
- Add a single change-drawing dialog, explicit application status, space lineage records and read-only overlay/side-by-side comparison.
- Preserve per-version CAD/PDF/image reference backgrounds with PPRJ9; exchange dated semantic drawings with PPKG2 and retain legacy readers.
- Materialize compatible legacy derived drawings through explicit conversion while preserving original data and identifiers.
- Extend connected CAD dimension notation, text layout, property transfer, arrays and transform input workflows; correct dimension keyword/input ownership.
- Repair modal keyboard boundaries and small-screen comparison scrolling.

