const SETTLES = 14;
const SECTIONS_A_SECOND = 2.8;
const MOST_SECTIONS = 8;

export class Pace {
  speed = 0;
  private last = window.scrollY;
  private usual = 0;

  step(seconds: number, section: number): boolean {
    const moved = window.scrollY - this.last;
    this.last = window.scrollY;
    this.speed = seconds === 0 ? 0 : moved / seconds;
    const sections = Math.min(MOST_SECTIONS, Math.abs(this.speed) / Math.max(1, section));
    this.usual += (sections - this.usual) * (1 - Math.exp(-SETTLES * seconds));
    return moved !== 0;
  }

  get isTooFastToRead(): boolean {
    return this.usual > SECTIONS_A_SECOND;
  }
}
