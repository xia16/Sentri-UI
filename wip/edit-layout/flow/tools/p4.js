module.exports=[
["      if (this.flowOn(u) && rm.id === u.roomId) { const F = this.FL,","      if (this.flowOn(u) && rm.id !== u.roomId) c.set('#E9E9E4');\n      if (this.flowOn(u) && rm.id === u.roomId) { const F = this.FL,"],
["m.visible = ed && !((rm.vt || 0) > 0.05); })); dirty = true; } }","m.visible = ed && !((rm.vt || 0) > 0.05); })); dirty = true; } }\n    if (this.rooms && this.flowOn && this.flowOn(this.ui()) !== this.flMarks) { this.flMarks = this.flowOn(this.ui()); this.rooms.forEach((rm) => (rm.marks || []).forEach((m) => { m.visible = !this.flMarks || rm.id === this.ui().roomId; })); dirty = true; }"],
["      else if (k === 'device') want = roomView && !intro","      else if (k === 'device' && this.flowOn(u)) want = false;\n      else if (k === 'odev' && this.flowOn(u)) want = false;\n      else if (k === 'device') want = roomView && !intro"],
];
