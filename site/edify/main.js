// Edify Rota marketing site. No dependencies. The calculators match site/main.js and the product's
// own rules (src/engine/cost.ts, src/engine/pricing.ts).

// Mobile nav
const toggle = document.querySelector('.nav-toggle');
const links = document.getElementById('nav-links');
toggle.addEventListener('click', () => {
  const open = links.classList.toggle('open');
  toggle.setAttribute('aria-expanded', String(open));
  toggle.textContent = open ? 'Close' : 'Menu';
});
links.addEventListener('click', (e) => {
  if (e.target.tagName === 'A') {
    links.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.textContent = 'Menu';
  }
});

// Reveal on scroll
const io = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      }
    }
  },
  { threshold: 0.12 },
);
document.querySelectorAll('.reveal').forEach((el) => io.observe(el));

// True cost calculator. Mirrors employeeWeekCost in src/engine/cost.ts:
// on-costs are worked on the whole week, so the shift's cost is the week
// with it minus the week without it.
const RATES = {
  holiday: 0.1207,
  niRate: 0.15,
  niThreshold: 96,
  pensionLower: 120,
  pensionUpper: 967,
  pensionRate: 0.03,
};

function weekCost(hours, rate, contracted, pension) {
  const gross = Math.max(hours, contracted) * rate;
  const holiday = gross * RATES.holiday;
  const earnings = gross + holiday;
  const ni = Math.max(0, earnings - RATES.niThreshold) * RATES.niRate;
  const pen = pension
    ? Math.max(0, Math.min(earnings, RATES.pensionUpper) - RATES.pensionLower) * RATES.pensionRate
    : 0;
  return { gross, holiday, ni, pension: pen, total: gross + holiday + ni + pen };
}

const $ = (id) => document.getElementById(id);
const gbp = (n) => '£' + n.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const gbp0 = (n) => '£' + Math.round(n).toLocaleString('en-GB');

function updateCalc() {
  const rate = Number($('i-rate').value);
  const hours = Number($('i-hours').value);
  const week = Number($('i-week').value);
  const contracted = Number($('i-contract').value);
  const pension = $('i-pension').checked;

  $('o-rate').textContent = gbp(rate);
  $('o-hours').textContent = hours + 'h';
  $('o-week').textContent = week + 'h';
  $('o-contract').textContent = contracted + 'h';

  const before = weekCost(week, rate, contracted, pension);
  const after = weekCost(week + hours, rate, contracted, pension);
  const d = {
    gross: after.gross - before.gross,
    holiday: after.holiday - before.holiday,
    ni: after.ni - before.ni,
    pension: after.pension - before.pension,
    total: after.total - before.total,
  };
  const naive = rate * hours;

  $('r-naive').textContent = gbp0(naive);
  $('r-marginal').textContent = gbp0(d.total);
  $('r-gross').textContent = gbp(d.gross);
  $('r-holiday').textContent = gbp(d.holiday);
  $('r-ni').textContent = gbp(d.ni);
  $('r-pension').textContent = gbp(d.pension);
  $('r-total').textContent = gbp(d.total);

  const diff = d.total - naive;
  const pct = naive > 0 ? Math.round((diff / naive) * 100) : 0;
  let verdict;
  if (d.total < 0.005) {
    verdict = 'This shift sits inside guaranteed contracted hours. You are already paying for it, so it adds <b>nothing</b> to the week. Rate times hours would have told you to cut it.';
  } else if (diff > 0) {
    verdict = `This shift costs <b>${gbp(diff)} more</b> than the rota tool shows, ${pct}% on top of the headline rate. Across every shift in the week, that is the gap between the rota and the P&L.`;
  } else {
    verdict = `This shift costs <b>${gbp(-diff)} less</b> than rate times hours, because part of it is already covered by guaranteed hours.`;
  }
  $('r-verdict').innerHTML = verdict;
}

['i-rate', 'i-hours', 'i-week', 'i-contract', 'i-pension'].forEach((id) => $(id).addEventListener('input', updateCalc));
updateCalc();

// Price calculator. Mirrors PRICING and quote in src/engine/pricing.ts, which Stripe and the Billing page
// charge from; server/pricing.test.ts fails if these figures drift from it.
const PRICING = {
  bands: [
    { from: 1, to: 5, monthlyPence: 11900 },
    { from: 6, to: null, monthlyPence: 9900 },
  ],
  vatRate: 0.2,
  annualMonthsCharged: 10,
  selfServeMaxSites: 20,
};
// A loaded hour of floor staff at the National Living Wage: rate, holiday accrual and employer NI.
const LOADED_HOUR = 12.71 * (1 + RATES.holiday) * (1 + RATES.niRate);

function priceQuote(sites, yearly) {
  const months = yearly ? PRICING.annualMonthsCharged : 1;
  const lines = [];
  for (const band of PRICING.bands) {
    const n = Math.max(0, Math.min(sites, band.to ?? Infinity) - band.from + 1);
    if (n > 0) lines.push({ sites: n, unit: (band.monthlyPence * months) / 100 });
  }
  const net = lines.reduce((sum, l) => sum + l.sites * l.unit, 0);
  const vat = Math.round(net * PRICING.vatRate * 100) / 100;
  return { lines, net, vat, gross: net + vat, perSiteMonth: net / (yearly ? 12 : 1) / sites };
}

const plural = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;
const money = (n) => (Number.isInteger(n) ? gbp0(n) : gbp(n));

function updatePrice() {
  const sites = Number($('i-sites').value);
  const yearly = $('i-yearly').checked;
  const group = sites > PRICING.selfServeMaxSites;
  $('o-sites').textContent = group ? `${PRICING.selfServeMaxSites}+ sites` : plural(sites, 'site');
  $('price-self').hidden = group;
  $('price-group').hidden = !group;
  if (group) return;
  const q = priceQuote(sites, yearly);
  const per = yearly ? 'a year' : 'a month';
  $('q-per-site').textContent = gbp0(q.perSiteMonth);
  $('q-period-label').textContent = `Total ${per}`;
  $('q-net').textContent = gbp0(q.net);
  $('q-lines').innerHTML = q.lines.map((l) => `<tr><td>${plural(l.sites, 'site')} at ${money(l.unit)} ${per}</td><td>${money(l.sites * l.unit)}</td></tr>`).join('');
  $('q-vat').textContent = gbp(q.vat);
  $('q-total-label').textContent = `Total ${per} with VAT`;
  $('q-gross').textContent = gbp(q.gross);
  const hours = (q.perSiteMonth * 12) / 52 / LOADED_HOUR;
  $('q-payback').innerHTML = `Pays for itself if it trims <b>${hours < 2 ? 'under two hours' : `${Math.ceil(hours)} hours`}</b> of labour a week at each site. Most rotas carry far more than that over demand.`;
}

['i-sites', 'i-yearly'].forEach((id) => $(id).addEventListener('input', updatePrice));
$('p-band-1').textContent = gbp0(PRICING.bands[0].monthlyPence / 100);
$('p-band-2').textContent = gbp0(PRICING.bands[1].monthlyPence / 100);
updatePrice();
