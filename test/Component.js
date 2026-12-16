it('setOption getOption and setHtml sync', function() {
    const container = document.createElement('div');
    let fromOption;
    let changed;

    class Comp extends Component {
        constructor(container, options) {
            super(container);
            this.setup(
                {
                    defaults: { a: 0, b: 2 },
                    option: {
                        a: this.onA
                    }
                },
                options
            );
            this.setHtml('<div></div>');
        }
        onA = (val, oldVal) => {
            fromOption = [val, oldVal];
        };
    }

    const component = new Comp(container, { a: 1 });
    expect(component.getOption('a')).to.equal(1);
    expect(component.getOption('b')).to.equal(2);
    expect(fromOption).to.eql([1, undefined]);

    component.on('changeOption', function(name, val, oldVal) {
        changed = [name, val, oldVal];
    });
    component.setOption('a', 1);
    expect(changed).to.be.undefined;
    component.setOption('a', 3);
    expect(changed).to.eql(['a', 3, 1]);
    expect(fromOption).to.eql([3, 1]);
    component.setOption({ b: 4 });
    expect(changed).to.eql(['b', 4, 2]);

    component.destroy();
});

it('defaults function', function() {
    const container = document.createElement('div');

    class Comp extends Component {
        constructor(container, options) {
            super(container);
            this.setup(
                {
                    defaults() {
                        return { n: 1 };
                    }
                },
                options
            );
            this.setHtml('<span class="label"></span>');
        }
    }

    const component = new Comp(container, { n: 2 });
    expect(component.getOption('n')).to.equal(2);
    expect(component.find('.label').length).to.equal(1);

    component.destroy();
});

it('undefined option falls back to default', function() {
    const container = document.createElement('div');

    class Comp extends Component {
        constructor(container, options) {
            super(container);
            this.setup(
                {
                    defaults: { n: 1, s: 'x', o: null }
                },
                options
            );
        }
    }

    const component = new Comp(container, { n: undefined, s: 'y', o: null });
    expect(component.getOption('n')).to.equal(1);
    expect(component.getOption('s')).to.equal('y');
    expect(component.getOption('o')).to.equal(null);

    component.destroy();
});

it('setOption to undefined', function() {
    const container = document.createElement('div');

    class Comp extends Component {
        constructor(container, options) {
            super(container);
            this.setup(
                {
                    defaults: { n: 1 }
                },
                options
            );
        }
    }

    const component = new Comp(container);
    expect(component.getOption('n')).to.equal(1);

    component.setOption('n', undefined);
    expect(component.getOption('n')).to.be.undefined;

    component.destroy();
});

it('option handlers run in defaults order', function() {
    const container = document.createElement('div');
    const calls = [];

    class Comp extends Component {
        constructor(container, options) {
            super(container);
            this.setup(
                {
                    defaults: { value: 0, disabled: false },
                    option: {
                        value: this.onValue,
                        disabled: this.onDisabled
                    }
                },
                options
            );
            this.setHtml('<span></span>');
        }
        onValue = () => {
            calls.push('value');
        };
        onDisabled = () => {
            calls.push('disabled');
        };
    }

    const component = new Comp(container, { disabled: true });
    expect(calls).to.eql(['value', 'disabled']);

    component.destroy();
});

it('events hash', function() {
    const container = document.createElement('div');
    document.body.appendChild(container);

    class Comp extends Component {
        constructor(container, options) {
            super(container);
            this.setup(
                {
                    events: {
                        'click .go': this.onGo,
                        click: this.onRoot
                    }
                },
                options
            );
            this.clicked = 0;
            this.rootClicked = 0;
            this.setHtml('<button class="go">go</button>');
        }
        onGo = () => {
            this.clicked++;
        };
        onRoot = () => {
            this.rootClicked++;
        };
    }

    const component = new Comp(container);
    container.querySelector('button').click();
    expect(component.clicked).to.equal(1);
    expect(component.rootClicked).to.equal(1);

    component.destroy();
    document.body.removeChild(container);
});

it('listen', function() {
    const container = document.createElement('div');
    document.body.appendChild(container);

    const component = new Component(container);
    component.setHtml('<button class="ok">ok</button>');

    let count = 0;
    component.listen('click', '.ok', function() {
        count++;
    });
    container.querySelector('button').click();
    expect(count).to.equal(1);

    component.destroy();
    expect(container.innerHTML).to.equal('');

    document.body.removeChild(container);
});

it('counter', function() {
    class Badge extends Component {
        constructor(container, options) {
            super(container);
            this.setup(
                {
                    defaults: { count: 0 },
                    option: {
                        count: this.onCount
                    }
                },
                options
            );
            this.setHtml('<span class="count"></span>');
        }
        onCount = val => {
            this.find('.count').text(String(val));
        };
    }

    class Counter extends Component {
        constructor(container, options) {
            super(container);
            this.setup(
                {
                    defaults: { value: 0, disabled: false },
                    option: {
                        value: this.onValue,
                        disabled: this.onDisabled
                    },
                    events: {
                        'click .inc': this.inc,
                        'click .dec': this.dec
                    }
                },
                options
            );
            this.setHtml(
                '<button class="dec">-</button>' +
                    '<span class="val"></span>' +
                    '<button class="inc">+</button>' +
                    '<span class="badge"></span>'
            );
            this._badge = new Badge(this.find('.badge').get(0), {
                count: this.getOption('value')
            });
        }
        onValue = val => {
            this.find('.val').text(String(val));
            if (this._badge) this._badge.setOption('count', val);
        };
        onDisabled = val => {
            this.$container[val ? 'addClass' : 'rmClass']('disabled');
        };
        inc = () => {
            if (this.getOption('disabled')) return;
            this.setOption('value', this.getOption('value') + 1);
        };
        dec = () => {
            if (this.getOption('disabled')) return;
            this.setOption('value', this.getOption('value') - 1);
        };
        destroy() {
            this._badge.destroy();
            super.destroy();
        }
    }

    const container = document.createElement('div');
    document.body.appendChild(container);
    const counter = new Counter(container, { value: 1 });
    expect(counter.getOption('value')).to.equal(1);
    expect(counter.find('.val').text()).to.equal('1');
    expect(counter._badge.find('.count').text()).to.equal('1');

    let changed;
    counter.on('changeOption', function(name, val) {
        changed = [name, val];
    });
    container.querySelector('.inc').click();
    expect(counter.getOption('value')).to.equal(2);
    expect(changed).to.eql(['value', 2]);
    expect(counter._badge.find('.count').text()).to.equal('2');

    counter.setOption('disabled', true);
    expect(counter.$container.hasClass('disabled')).to.be.true;

    counter.destroy();
    document.body.removeChild(container);
});
