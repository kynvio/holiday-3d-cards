/** A landed-bead chain ends when the tray empties or a gap exceeds five seconds. */
export class CandyCombo {
  private last = -Infinity;
  private count = 0;
  private rewarded = false;

  pop(now:number,remaining:number) {
    if(now-this.last>5000)this.reset();
    this.last=now;
    const count=++this.count,cleared=remaining===0;
    const celebrate=!this.rewarded && (count>=6||cleared);
    this.rewarded ||= celebrate;
    if(cleared)this.reset();
    return {count,cleared,celebrate};
  }

  reset(){
    this.last=-Infinity;this.count=0;this.rewarded=false;
  }
}
