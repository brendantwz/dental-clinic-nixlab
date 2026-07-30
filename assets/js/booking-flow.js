/* ============================================================
   DENTAL CLINIC TEMPLATE — booking-flow.js
   "Book Your Visit" questionnaire CTA.

   General booking CTAs (nav, hero, banners, floating button) open a
   short form — Patient Type, Reason for Visit, Preferred Date/Time,
   Name, Phone — then compile it into one pre-filled WhatsApp message.
   The point: a new patient walks in already told when they want to
   come and why, instead of a blank "hi" that starts the back-and-forth
   from zero.

   Dedicated service-page CTAs (see services.html) deliberately do NOT
   use this modal — they're a lower-friction "tell me more" link with
   a simple pre-filled message, wired directly as plain anchors.

   No backend on a static template, so "storing" the answers means:
   logged to localStorage as a lightweight client-side record, then
   merged into the outbound WhatsApp message, which becomes the real
   system of record once the chat starts.
   Vanilla JS, zero dependencies.
   ============================================================ */

(function () {
  'use strict';

  var WHATSAPP_NUMBER = '[WHATSAPP_NUMBER]';
  var CLINIC_NAME      = '[Clinic Name]';

  var REASONS = [
    'General Check-Up & Cleaning',
    'Teeth Whitening',
    'Braces / Orthodontics',
    'Dental Implants',
    'Root Canal Treatment',
    'Emergency Care',
    'Other / Not Sure'
  ];

  var TIME_SLOTS = [
    'Morning (9am – 12pm)',
    'Afternoon (12pm – 4pm)',
    'Evening (4pm – 6pm)'
  ];

  /* === BUILD MODAL MARKUP ONCE === */
  var modal = document.createElement('div');
  modal.className = 'bflow';
  modal.setAttribute('aria-hidden', 'true');
  modal.innerHTML =
    '<div class="bflow__backdrop" data-bflow-close></div>' +
    '<div class="bflow__panel" role="dialog" aria-modal="true" aria-labelledby="bflowTitle">' +
      '<button type="button" class="bflow__close" data-bflow-close aria-label="Close">&times;</button>' +
      '<div class="bflow__icon">🦷</div>' +
      '<h3 id="bflowTitle">Book Your Visit</h3>' +
      '<p class="bflow__sub">A few quick details help us find you the right slot — takes under a minute.</p>' +
      '<form data-bflow-form novalidate>' +

        '<div class="form-group">' +
          '<label>Patient Type *</label>' +
          '<div class="bflow__pills" data-bflow-patient-type>' +
            '<label class="bflow__pill"><input type="radio" name="patientType" value="New" checked /><span>New Patient</span></label>' +
            '<label class="bflow__pill"><input type="radio" name="patientType" value="Returning" /><span>Returning Patient</span></label>' +
          '</div>' +
        '</div>' +

        '<div class="form-group">' +
          '<label for="bflowReason">Reason for Visit *</label>' +
          '<select id="bflowReason" name="reason" required></select>' +
        '</div>' +

        '<div class="form-row">' +
          '<div class="form-group">' +
            '<label for="bflowDate">Preferred Date *</label>' +
            '<input type="date" id="bflowDate" name="date" required />' +
          '</div>' +
          '<div class="form-group">' +
            '<label for="bflowTime">Preferred Time *</label>' +
            '<select id="bflowTime" name="time" required></select>' +
          '</div>' +
        '</div>' +

        '<div class="form-row">' +
          '<div class="form-group">' +
            '<label for="bflowName">Name *</label>' +
            '<input type="text" id="bflowName" name="name" placeholder="Your full name" required autocomplete="off" />' +
          '</div>' +
          '<div class="form-group">' +
            '<label for="bflowPhone">Phone Number *</label>' +
            '<input type="tel" id="bflowPhone" name="phone" placeholder="+60 12-345 6789" required autocomplete="off" />' +
          '</div>' +
        '</div>' +

        '<button type="submit" class="btn btn-wa bflow__submit">' +
          '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>' +
          'Send via WhatsApp' +
        '</button>' +
      '</form>' +
    '</div>';
  document.body.appendChild(modal);

  var reasonSelect = modal.querySelector('#bflowReason');
  REASONS.forEach(function (r) {
    var opt = document.createElement('option');
    opt.value = r;
    opt.textContent = r;
    reasonSelect.appendChild(opt);
  });

  var timeSelect = modal.querySelector('#bflowTime');
  TIME_SLOTS.forEach(function (t) {
    var opt = document.createElement('option');
    opt.value = t;
    opt.textContent = t;
    timeSelect.appendChild(opt);
  });

  var form = modal.querySelector('[data-bflow-form]');
  var dateInput = modal.querySelector('#bflowDate');
  dateInput.min = new Date().toISOString().split('T')[0];

  var pendingReason = '';

  function openModal() {
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    if (pendingReason) reasonSelect.value = pendingReason;
    setTimeout(function () { modal.querySelector('#bflowName').focus(); }, 50);
  }

  function closeModal() {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  function formatDate(isoDate) {
    var d = new Date(isoDate + 'T00:00:00');
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var patientType = modal.querySelector('input[name="patientType"]:checked').value;
    var reason   = reasonSelect.value;
    var date     = dateInput.value;
    var time     = timeSelect.value;
    var name     = modal.querySelector('#bflowName').value.trim();
    var phone    = modal.querySelector('#bflowPhone').value.trim();

    if (!name || !phone || !date) return;

    var prettyDate = formatDate(date);

    var record = {
      patientType: patientType, reason: reason, date: date, time: time,
      name: name, phone: phone, timestamp: new Date().toISOString()
    };
    try {
      var log = JSON.parse(localStorage.getItem('ndc_bookings') || '[]');
      log.push(record);
      localStorage.setItem('ndc_bookings', JSON.stringify(log));
    } catch (err) { /* storage unavailable — proceed anyway */ }

    var message = 'Hi, my name is ' + name + '. I am a ' + patientType +
      ' patient looking to book a ' + reason + ' on ' + prettyDate +
      ' at ' + time + '. Is this slot available?';

    var text = encodeURIComponent(message);
    window.open('https://wa.me/' + WHATSAPP_NUMBER + '?text=' + text, '_blank', 'noopener');

    closeModal();
    form.reset();
    pendingReason = '';
  });

  modal.querySelectorAll('[data-bflow-close]').forEach(function (el) {
    el.addEventListener('click', closeModal);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && modal.classList.contains('is-open')) closeModal();
  });

  /* === WIRE UP GENERAL BOOKING CTAs === */
  document.querySelectorAll('[data-booking-open]').forEach(function (trigger) {
    trigger.addEventListener('click', function (e) {
      e.preventDefault();
      pendingReason = trigger.getAttribute('data-reason') || '';
      openModal();
    });
  });

})();
