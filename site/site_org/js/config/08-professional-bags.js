/* Display-only catalog for professional report bags. These entries are not templates. */
window.PROFESSIONAL_BAGS = [
  {
    id: 'school-lab-minutes',
    name: 'محضر المختبر المدرسي',
    groups: [
      { name: 'تجهيز وتشغيل المختبر', reports: [
        'تجهيز المختبر والأركان العلمية',
        'تفعيل التجارب العملية الأسبوعية',
        'تنظيم جدول إشغال المختبر',
        'تفعيل المختبرات الافتراضية'
      ]},
      { name: 'العهدة والمواد والمخزون', reports: [
        'إدارة العهدة والجرد والتالف والاحتياج',
        'إدارة المواد الكيميائية والنفايات'
      ]},
      { name: 'السلامة والصيانة', reports: [
        'السلامة المخبرية والوقاية والتوعية',
        'صيانة ومعايرة الأجهزة العلمية'
      ]},
      { name: 'البحث والأنشطة العلمية', reports: [
        'دعم الموهوبين والبحث العلمي',
        'المبادرات العلمية ومعرض العلوم'
      ]},
      { name: 'التوثيق والإنجاز', reports: [
        'تحديث بيانات المختبر في نظام نور',
        'الإنجاز الفصلي لمحضر المختبر'
      ]}
    ]
  }
];

window.createProfessionalBagCatalog = function (instance, searchQuery, forceOpen) {
  var query=(searchQuery||'').trim().toLowerCase();
  forceOpen=!!forceOpen;
  var doc = document;
  var bag = (window.PROFESSIONAL_BAGS || [])[0];
  if (!bag) return doc.createDocumentFragment();
  var prefix = 'professional-bag-' + (instance || 'catalog');
  var activeTemplateIds = {
    'تفعيل التجارب العملية الأسبوعية': 'professional_lab_weekly_practical_experiments',
    'تفعيل المختبرات الافتراضية': 'professional_lab_virtual_labs_activation',
    'تنظيم جدول إشغال المختبر': 'professional_lab_occupancy_schedule',
    'تجهيز المختبر والأركان العلمية': 'professional_lab_setup_scientific_corners'
  };
  function templateIdForReport(report) { return activeTemplateIds[report] || ''; }
  function templateNameForId(id) {
    return Object.keys(activeTemplateIds).find(function (name) { return activeTemplateIds[name] === id; }) || '';
  }
  function node(tag, className, text) {
    var el = doc.createElement(tag);
    if (className) el.className = className;
    if (text != null) el.textContent = text;
    return el;
  }
  if (instance === 'home') {
    var homeSection = node('section', 'professional-bags');
    var homeRoot = node('div', 'professional-bag-home');
    var bagCategory = node('section', 'cat professional-bag-level professional-bag-category');
    var homeBagOpen = !(window.matchMedia && window.matchMedia('(max-width:640px)').matches);
    bagCategory.classList.toggle('open', homeBagOpen);
    var bagHeader = node('button', 'cat-h');
    bagHeader.type = 'button';
    bagHeader.setAttribute('aria-expanded', String(homeBagOpen));
    bagHeader.setAttribute('aria-controls', prefix + '-groups');
    bagHeader.appendChild(node('span', 'num', '08'));
    bagHeader.appendChild(node('span', 'ttl', bag.name));
    bagHeader.appendChild(node('span', 'cnt', bag.groups.length + ' مجموعات'));
    var bagChevron = node('span', 'chev');
    bagChevron.setAttribute('aria-hidden', 'true');
    bagChevron.innerHTML = '<svg class="i" viewBox="0 0 24 24"><path d="m9 6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    bagHeader.appendChild(bagChevron);
    var bagBody = node('div', 'cat-body');
    bagBody.id = prefix + '-groups';
    bagBody.inert = !homeBagOpen;
    var bagInner = node('div', 'cat-inner');
    var groups = node('div', 'professional-bag-groups');
    bag.groups.forEach(function (group, groupIndex) {
      var groupId = prefix + '-group-' + groupIndex;
      var groupCategory = node('section', 'cat professional-bag-level professional-bag-group');
      var groupHeader = node('button', 'cat-h');
      groupHeader.type = 'button';
      groupHeader.setAttribute('aria-expanded', 'false');
      groupHeader.setAttribute('aria-controls', groupId);
      groupHeader.appendChild(node('span', 'ttl', group.name));
      groupHeader.appendChild(node('span', 'cnt', group.reports.length + ' تقارير'));
      var groupChevron = node('span', 'chev');
      groupChevron.setAttribute('aria-hidden', 'true');
      groupChevron.innerHTML = bagChevron.innerHTML;
      groupHeader.appendChild(groupChevron);
      var groupBody = node('div', 'cat-body');
      groupBody.id = groupId;
      groupBody.inert = true;
      var groupInner = node('div', 'cat-inner');
      var reportGrid = node('div', 't-grid professional-bag-reports');
      group.reports.forEach(function (report) {
        var templateId = templateIdForReport(report);
        var active = !!templateId;
        var item = node(active ? 'button' : 'div', 't-card professional-bag-report' + (active ? ' is-active' : ''));
        if (active) {
          item.type = 'button';
          item.dataset.templateId = templateId;
        } else {
          item.setAttribute('role', 'listitem');
          item.setAttribute('aria-disabled', 'true');
        }
        item.appendChild(node('span', 't-name', report));
        if (!active) item.appendChild(node('span', 'professional-bag-status', 'قريباً'));
        reportGrid.appendChild(item);
      });
      groupInner.appendChild(reportGrid);
      groupBody.appendChild(groupInner);
      groupCategory.appendChild(groupHeader);
      groupCategory.appendChild(groupBody);
      groups.appendChild(groupCategory);
    });
    bagInner.appendChild(groups);
    bagBody.appendChild(bagInner);
    bagCategory.appendChild(bagHeader);
    bagCategory.appendChild(bagBody);
    homeRoot.appendChild(bagCategory);
    homeSection.appendChild(homeRoot);
    homeRoot.addEventListener('click', function (event) {
      var button = event.target.closest('.professional-bag-level>.cat-h');
      if (button && homeRoot.contains(button)) {
        var level = button.parentElement;
        var expanded = level.classList.toggle('open');
        button.setAttribute('aria-expanded', String(expanded));
        level.querySelector(':scope>.cat-body').inert = !expanded;
        return;
      }
      var activeReport = event.target.closest('.professional-bag-report[data-template-id]');
      if (activeReport && homeRoot.contains(activeReport)) {
        var detail = { typeId: activeReport.dataset.templateId, name: templateNameForId(activeReport.dataset.templateId) };
        console.info('[PRO BAG DEBUG] home card click: success', { typeId: detail.typeId });
        try {
          var selectedEvent = new CustomEvent('report-type-selected', { detail: detail });
          var dispatchAccepted = document.dispatchEvent(selectedEvent);
          console.info('[PRO BAG DEBUG] home report-type-selected dispatch: completed', { defaultPrevented: selectedEvent.defaultPrevented, dispatchAccepted: dispatchAccepted });
        } catch (error) {
          console.error('[PRO BAG DEBUG] home report-type-selected dispatch: exception', error);
          throw error;
        }
      }
    });
    var homeCanTilt = window.matchMedia && window.matchMedia('(hover:hover) and (pointer:fine)').matches && !window.matchMedia('(prefers-reduced-motion:reduce)').matches;
    if (homeCanTilt) {
      var homeFrame = 0;
      homeRoot.addEventListener('pointermove', function (event) {
        var card = event.target.closest('.professional-bag-report.t-card');
        if (!card || homeFrame) return;
        homeFrame = window.requestAnimationFrame(function () {
          homeFrame = 0;
          if (!card.matches(':hover')) return;
          var rect = card.getBoundingClientRect();
          var x = (event.clientX - rect.left) / rect.width - .5;
          var y = (event.clientY - rect.top) / rect.height - .5;
          card.style.setProperty('--rx', (-y * 6).toFixed(2) + 'deg');
          card.style.setProperty('--ry', (x * 6).toFixed(2) + 'deg');
        });
      });
      homeRoot.addEventListener('pointerout', function (event) {
        var card = event.target.closest('.professional-bag-report.t-card');
        if (card && !card.contains(event.relatedTarget)) {
          card.style.removeProperty('--rx');
          card.style.removeProperty('--ry');
        }
      });
    }
    return homeSection;
  }
  function disclosure(parent, title, count, iconName, id, extraClass, subtitle) {
    var branch = node('section', 'tacc professional-bag-branch' + (extraClass ? ' ' + extraClass : ''));
    var button = node('button', 'tacc-hd');
    button.type = 'button';
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-controls', id);
    var icon = node('span', 'tacc-ic');
    icon.appendChild(node('span', 'ms', iconName));
    var copy = node('span', 'tacc-txt');
    var label = node('b', '', title);
    label.appendChild(node('span', 'tacc-cnt', String(count)));
    copy.appendChild(label);
    if (subtitle) copy.appendChild(node('small', '', subtitle));
    button.appendChild(icon);
    button.appendChild(copy);
    button.appendChild(node('span', 'tacc-chv ms', 'expand_more'));
    var panel = node('div', 'tacc-bd');
    panel.id = id;
    panel.setAttribute('role', 'group');
    branch.appendChild(button);
    branch.appendChild(panel);
    parent.appendChild(branch);
    return { branch: branch, panel: panel };
  }

  var section = node('section', 'professional-bags');
  var root = node('div', 'professional-bag-root professional-bag-' + (instance || 'catalog'));
  var list = node('div', 'tacc-list');
  var bagDisclosure = disclosure(list, bag.name, bag.groups.length, 'science', prefix + '-bag', 'professional-bag', 'حقيبة مهنية');
  var groupList = node('div', 'tacc-list professional-bag-group-list');
  var matchedReports = 0;
  var bagNameMatches = !!query && bag.name.toLowerCase().indexOf(query)>-1;
  bag.groups.forEach(function (group, groupIndex) {
    var groupNameMatches = !!query && group.name.toLowerCase().indexOf(query)>-1;
    var reports = group.reports.filter(function (report) {
      return !query || bagNameMatches || groupNameMatches || report.toLowerCase().indexOf(query)>-1;
    });
    if (!reports.length) return;
    matchedReports += reports.length;
    var groupDisclosure = disclosure(groupList, group.name, reports.length, 'biotech', prefix + '-group-' + groupIndex, 'professional-bag-group');
    groupDisclosure.panel.classList.add('professional-bag-reports');
    groupDisclosure.panel.setAttribute('role', 'list');
    reports.forEach(function (report) {
      var templateId = templateIdForReport(report);
      var active = !!templateId;
      var item = node(active ? 'button' : 'div', 'tacc-it professional-bag-report t-card' + (active ? ' is-active' : ''));
      if (active) {
        item.type = 'button';
        item.dataset.templateId = templateId;
      } else {
        item.setAttribute('role', 'listitem');
        item.setAttribute('aria-disabled', 'true');
      }
      item.appendChild(node('span', 'tacc-it-t', report));
      if (!active) item.appendChild(node('span', 'professional-bag-status', 'قريباً'));
      groupDisclosure.panel.appendChild(item);
    });
    var groupOpen=!!query||forceOpen;
    if(groupOpen){
      groupDisclosure.branch.classList.add('open');
      groupDisclosure.branch.querySelector('.tacc-hd').setAttribute('aria-expanded','true');
    }
  });
  bagDisclosure.panel.appendChild(groupList);
  var bagOpen=!!query||forceOpen;
  if(bagOpen){
    bagDisclosure.branch.classList.add('open');
    bagDisclosure.branch.querySelector('.tacc-hd').setAttribute('aria-expanded','true');
  }
  root.appendChild(list);
  section.appendChild(root);
  section.dataset.resultCount=String(matchedReports);

  root.addEventListener('click', function (event) {
    var button = event.target.closest('.tacc-hd');
    if (button && root.contains(button)) {
      var branch = button.closest('.professional-bag-branch');
      if (!branch) return;
      var expanded = branch.classList.toggle('open');
      button.setAttribute('aria-expanded', String(expanded));
      return;
    }
    var activeReport = event.target.closest('.professional-bag-report[data-template-id]');
    if (activeReport && root.contains(activeReport)) {
      var templateName = templateNameForId(activeReport.dataset.templateId);
      var applyAvailable = typeof window.applyTemplateImmediately === 'function';
      console.info('[PRO BAG DEBUG] report-types window card click: success', { typeId: activeReport.dataset.templateId, applyTemplateImmediatelyAvailable: applyAvailable });
      if (!applyAvailable) {
        console.error('[PRO BAG DEBUG] report-types window applyTemplateImmediately: failure (function unavailable)');
        return;
      }
      try {
        var applied = window.applyTemplateImmediately(templateName);
        console.info('[PRO BAG DEBUG] report-types window applyTemplateImmediately: ' + (applied ? 'success' : 'failure'), { templateFound: !!T[templateName] });
      } catch (error) {
        console.error('[PRO BAG DEBUG] report-types window applyTemplateImmediately: exception', error);
        throw error;
      }
    }
  });

  var canTilt = window.matchMedia && window.matchMedia('(hover:hover) and (pointer:fine)').matches && !window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  if (canTilt) {
    var frame = 0;
    root.addEventListener('pointermove', function (event) {
      var card = event.target.closest('.professional-bag-report.t-card');
      if (!card || frame) return;
      frame = window.requestAnimationFrame(function () {
        frame = 0;
        if (!card.matches(':hover')) return;
        var rect = card.getBoundingClientRect();
        var x = (event.clientX - rect.left) / rect.width - .5;
        var y = (event.clientY - rect.top) / rect.height - .5;
        card.style.setProperty('--rx', (-y * 6).toFixed(2) + 'deg');
        card.style.setProperty('--ry', (x * 6).toFixed(2) + 'deg');
      });
    });
    root.addEventListener('pointerout', function (event) {
      var card = event.target.closest('.professional-bag-report.t-card');
      if (card && !card.contains(event.relatedTarget)) {
        card.style.removeProperty('--rx');
        card.style.removeProperty('--ry');
      }
    });
  }
  return section;
};
