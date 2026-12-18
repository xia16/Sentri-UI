const P=require('./pp.cjs');const R=String.raw;
P('flow.ui.js',[
[R`this.say('Delete lane B', 'h'); this.flRaw({ op: 'remove_lane', room: 'g2', lane: 1 }); this.sync(['g2']);`, R`this.say('Delete lane B', 'h'); this.E.applyOps(this.M(), [{ op: 'remove_lane', room: 'g2', lane: 1 }], { mutate: true });`],
[R`this.say('Add a lane in line after lane D', 'h'); const res = this.flRaw({ op: 'place_lane', room: 'g2', inline: 'D' }); this.sync(['g2']);`, R`this.say('Add a lane in line after lane D', 'h'); const res = this.E.applyOps(this.M(), [{ op: 'place_lane', room: 'g2', inline: 'D' }], { mutate: true });`],
]);
