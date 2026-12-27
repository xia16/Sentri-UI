// The views the blind readers see. Frozen on 23 December 2026: the share of clear views is counted over this list. [route, width]. Rooms h1 and h2 are stress rooms, they get a normal name in the picture
export const VIEWS = [
  ['home'], ['home at:0/14:10', 360], ['s1 finish-room'],
  ['s1'], ['s2'], ['g1', 360], ['g3'], ['gb'], ['f1'], ['n1', 320], ['q1'], ['sk'],
  ['s1 task:heat'], ['s1 task:breed'], ['s1 at:0/14:40 task:breed', 360], ['s2 task:ret'], ['s2 task:preg'], ['g1 task:vac'], ['g1 task:preg', 320], ['g1 task:move'], ['f1 task:far'], ['f1 task:proc', 360], ['n1 task:vac'], ['gb task:preg'], ['g3 task:heat'],
  ['s1 kind:treat'], ['s1 kind:fix', 360], ['s1 kind:feed'], ['s1 kind:watch'], ['g1 kind:feed'], ['f1 kind:watch', 320], ['n1 kind:treat'],
  ['s1 open:A13'], ['s1 open:B02'], ['s1 open:B02', 320], ['s1 task:heat open:A05'], ['s1 task:heat open:A05 ans:in'], ['s1 task:heat open:A02 ans:signs', 360], ['s1 task:heat open:B02'], ['s1 task:heat open:B09'],
  ['s1 task:breed open:A01'], ['s1 task:breed open:B05'], ['s1 task:breed open:B05 ans:mate'], ['s1 time:95 task:breed open:C11', 360],
  ['s2 task:preg open:B08'], ['s2 task:preg open:B08 ans:yes'], ['s2 task:preg open:B08 ans:no'], ['s2 task:ret open:A03'], ['s2 task:ret open:A03 ans:in', 320],
  ['g1 task:vac open:D02'], ['g1 task:vac open:D02 ans:yes', 360], ['g1 task:move open:D19'],
  ['f1 task:far open:A18'], ['f1 task:far open:A03', 320], ['f1 task:proc open:B01'], ['f1 open:B09'],
  ['s1 kind:treat open:D04'], ['s1 kind:treat open:D04 did:j4', 360], ['s1 kind:fix open:B11'], ['s1 kind:feed open:A04'], ['s1 kind:watch open:B02', 320],
  ['gb task:preg open:A01'], ['h2 open:A01'], ['h2 task:preg open:A02', 360], ['h2 open:A02'], ['n1 open:A05'], ['n1 kind:treat open:A05'], ['h2 task:preg open:A02 toloose'],
  ['s1 wide'], ['s1 task:heat wide', 360], ['s2 task:preg open:B04 close select pig:B04 pig:B05'], ['s1 q:B0'], ['s1 fold:'], ['s1 at:0/14:10'], ['s1 task:heat finish-task dofinish:task task:heat'],
  ['s1 open:D04 job:j4'], ['s1 open:B02 job:j3'], ['s1 open:B11 job:j2'], ['s1 open:B02 job:j5', 360], ['s1 kind:feed job:j6'], ['s1 open:A10 job:j6'], ['s1 open:D04 why:j4'],
  ['s1 task:heat finish-task'], ['s2 task:preg finish-task'], ['h1 switch', 360], ['h2 open:A02 all'], ['s1 task:heat heatlog'], ['s1 task:heat open:A03 ans:in today'], ['s1 open:B02 profile:B02'], ['s1 task:breed open:A01 dose:A01'],
  ['s1 task:breed at:2/06:30 missed'], ['s1 off task:heat open:A03 ans:in saved'], ['s1 open:B02 form:treat', 320], ['s1 open:B02 form:move'], ['f1 open:B12 form:foster'], ['s1 open:B02 form:mated'], ['q1 task:heat open:A01 form:paint', 360], ['s1 open:B02 record'],
].map(([route, w], i) => ({ id: 'v' + String(i + 1).padStart(2, '0'), route, w: w || 390, h: { 390: 844, 360: 740, 320: 640 }[w || 390] }));
