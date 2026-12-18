// screenshot one board (room agent): BOARD=W_x node tools/r9_room_board.cjs
const H = require('./h.cjs');
(async () => { const S = await H.open(process.env.BOARD, process.env.TAG || process.env.BOARD, { day: 1, wait: 4000 }); await S.shot('a'); console.log('errors', S.errs ? S.errs.length : '?'); await S.close(); })();
