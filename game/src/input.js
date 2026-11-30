export class InputHandler {
  constructor(canvas) {
    this.keys = {};
    this.mouse = {
      x: 0,
      y: 0,
      worldX: 0,
      worldY: 0,
      clicked: false,
      rightClicked: false,
    };
    this.selectedSlot = 0;
    this.buildMode = null;
    this.onAction = null;

    window.addEventListener('keydown', (e) => {
      this.keys[e.key.toLowerCase()] = true;
      if (['1','2','3','4','5'].includes(e.key)) {
        this.selectedSlot = parseInt(e.key) - 1;
        if (this.onAction) this.onAction('selectSlot', this.selectedSlot);
      }
      if (e.key.toLowerCase() === 'q') {
        if (this.onAction) this.onAction('eat');
      }
      if (e.key.toLowerCase() === 'b') {
        if (this.onAction) this.onAction('toggleBuild');
      }
      if (e.key.toLowerCase() === 'p') {
        if (this.onAction) this.onAction('pause');
      }
      if (e.key.toLowerCase() === 'm') {
        if (this.onAction) this.onAction('mute');
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.key.toLowerCase()] = false;
    });

    canvas.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = e.clientX - rect.left;
      this.mouse.y = e.clientY - rect.top;
    });

    canvas.addEventListener('click', (e) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = e.clientX - rect.left;
      this.mouse.y = e.clientY - rect.top;
      this.mouse.clicked = true;
      if (this.onAction) this.onAction('click', { x: this.mouse.x, y: this.mouse.y });
    });

    canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      this.mouse.rightClicked = true;
      if (this.onAction) this.onAction('rightClick');
    });
  }

  resetFrame() {
    this.mouse.clicked = false;
    this.mouse.rightClicked = false;
  }
}
