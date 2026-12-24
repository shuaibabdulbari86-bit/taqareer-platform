(function () {
  var script = document.currentScript;
  var panel = `
  <aside class="panel insp" id="panel" aria-label="لوحة الإعدادات">
    <div class="ptabs" role="tablist" hidden><button role="tab" id="tabR" aria-selected="true" aria-controls="pR" type="button">التقرير</button><button role="tab" id="tabA" aria-selected="false" aria-controls="pA" type="button">المظهر</button></div>
    <div class="grab" aria-hidden="true"></div>
    <div class="phead">
      <div class="phead-t"><span class="phead-ic"><svg class="i" aria-hidden="true"><use href="#i-sliders"/></svg></span><b id="ptitle">تخصيص التقرير</b></div>
      <div class="phead-actions"><button type="button" class="pback" id="pback" aria-label="رجوع"><svg class="i" aria-hidden="true"><use href="#i-arrow"/></svg></button><button type="button" class="pdone" id="pdone">تم</button><button class="pclose" id="pclose" type="button" aria-label="إغلاق"><svg class="i" aria-hidden="true"><use href="#i-x"/></svg></button></div>
    </div>
    <div class="jump seg insp-tabs" id="inspTabs" role="tablist" aria-label="أقسام التخصيص">
      <button type="button" role="tab" aria-selected="true" data-pane="pR" class="on"><svg class="i" aria-hidden="true"><use href="#i-page"/></svg>التقرير والصفحات</button>
      <button type="button" role="tab" aria-selected="false" data-pane="pA"><svg class="i" aria-hidden="true"><use href="#i-look"/></svg>التصميم والخط</button>
    </div>
    <div class="psc" id="psc">
      <div class="pbody insp-pane on" id="pR" role="tabpanel" aria-labelledby="tabR">
        <div class="prog" hidden><div class="ring" id="ring"><span id="pct">0%</span></div><div><h2>صفحات التقرير</h2><ul id="nav"></ul></div></div>

        <div class="isec">
          <div class="isec-h">إعدادات التقرير</div>
          <div class="igrp">
            <div class="irow row-seg">
              <span class="ir-l"><svg class="i" aria-hidden="true"><use href="#i-school"/></svg>المدرسة</span>
              <select id="gender" hidden aria-hidden="true" tabindex="-1"><option value="f">بنات</option><option value="m">بنين</option></select>
              <div class="seg seg-sm" id="genderSeg" role="radiogroup" aria-label="نوع المدرسة">
                <button type="button" role="radio" aria-checked="true" data-g="f" class="on">بنات</button>
                <button type="button" role="radio" aria-checked="false" data-g="m">بنين</button>
              </div>
            </div>
            <label class="irow tk fld"><span class="ir-l"><svg class="i" aria-hidden="true"><use href="#i-doc"/></svg>عنوان التوثيق</span><select id="ttlPick"></select></label>
            <label class="irow row tk"><span class="ir-l"><svg class="i" aria-hidden="true"><use href="#i-spark"/></svg>رؤية ورسالة وقيم المدرسة</span><input type="checkbox" id="vmv" role="switch"></label>
            <button type="button" class="irow irow-btn" id="addField"><span class="ir-l"><svg class="i" aria-hidden="true"><use href="#i-plus"/></svg>إضافة حقل جديد للجدول</span><span class="ir-tag">إضافة</span></button>
          </div>
          <div class="fobox" id="foBox" hidden><h4>حقول محذوفة (اضغط للاستعادة)</h4><div id="foList"></div></div>
        </div>

        <div class="isec mp">
          <div class="isec-h">صفحات التقرير حسب القالب</div>
          <p class="hint">تُحفظ خيارات الغلاف والشواهد والختام مستقلة لكل نوع تقرير.</p>
          <div class="igrp">
            <label class="irow row mp"><span class="ir-l"><svg class="i" aria-hidden="true"><use href="#i-page"/></svg>صفحة الغلاف</span><input type="checkbox" id="cvp" role="switch"></label>
            <label class="irow row mp"><span class="ir-l"><svg class="i" aria-hidden="true"><use href="#i-spark"/></svg>صفحة البسملة</span><input type="checkbox" id="bsm" role="switch"></label>
            <label class="irow row mp"><span class="ir-l"><svg class="i" aria-hidden="true"><use href="#i-img"/></svg>صفحة الشواهد</span><input type="checkbox" id="evp" role="switch"></label>
            <label class="irow row mp"><span class="ir-l">صفحة الختام</span><input type="checkbox" id="endp" role="switch"></label>
            <label class="irow row"><span class="ir-l"><svg class="i" aria-hidden="true"><use href="#i-hash"/></svg>ترقيم الصفحات</span><input type="checkbox" id="pn" role="switch"></label>
          </div>
        </div>

        <div class="isec mp">
          <div class="isec-h">رابط الشواهد (QR)</div>
          <div class="igrp igrp-pad">
            <label class="fld ifld"><span class="ir-l"><svg class="i" aria-hidden="true"><use href="#i-link"/></svg>الرابط المباشر</span><input id="urlIn" class="uin" type="url" dir="ltr" placeholder="https://…"><small class="hint">اختياري؛ أو أضف صوراً وملفات مباشرة بزر «شواهد».</small></label>
            <label class="fld ifld"><span class="ir-l"><svg class="i" aria-hidden="true"><use href="#i-qr"/></svg>تصميم الباركود</span><select id="qrStyle">
              <option value="1">رسمي افتراضي</option>
              <option value="2">نجوم احتفالية</option>
              <option value="3">إطار زهور</option>
              <option value="4">ورقة وقلم</option>
              <option value="5">قصاصات حلوى</option>
            </select></label>
          </div>
        </div>

        <details class="iacc mp"><summary><span class="ir-l"><svg class="i" aria-hidden="true"><use href="#i-layers"/></svg>أقسام إضافية</span></summary>
          <div class="igrp">
            <label class="irow row"><span class="ir-l">قسم المقدمة</span><input type="checkbox" id="xi" role="switch"></label>
            <label class="irow row"><span class="ir-l">قسم التوصيات</span><input type="checkbox" id="xr" role="switch"></label>
            <label class="irow row"><span class="ir-l">قسم التحديات والحلول</span><input type="checkbox" id="xc" role="switch"></label>
            <label class="irow row"><span class="ir-l">جدول توقيعات في الشواهد</span><input type="checkbox" id="sign" role="switch"></label>
            <label class="irow row"><span class="ir-l">اعتماد وتوقيع المعلمة والمديرة</span><input type="checkbox" id="apprv" role="switch"></label>
          </div>
        </details>

        <details class="iacc mp"><summary>خيارات صفحة الختام</summary><div class="igrp"><label class="fld ifld">تصميم صفحة الختام <select id="endsty"></select></label></div></details>

        <details class="iacc"><summary><span class="ir-l"><svg class="i" aria-hidden="true"><use href="#i-backup"/></svg>النسخ الاحتياطي والاستعادة</span></summary>
          <div class="igrp igrp-pad ibtns">
            <button class="sm" id="exp" type="button">تصدير نسخة (JSON)</button>
            <button class="sm" id="imp" type="button">استيراد نسخة</button>
            <button class="sm full" id="undoSaved" type="button">استعادة آخر نسخة قبل المسح</button>
          </div>
        </details>

        <div class="isec isec-danger">
          <button type="button" class="idanger" id="clear"><svg class="i" aria-hidden="true"><use href="#i-trash"/></svg>مسح بيانات التقرير الحالي</button>
        </div>
      </div>

      <div class="pbody insp-pane" id="pA" role="tabpanel" aria-labelledby="tabA" hidden>
        <div class="isec">
          <div class="isec-h">الإطار والألوان</div>
          <div class="igrp igrp-pad">
            <label class="fld ifld"><span class="ir-l"><svg class="i" aria-hidden="true"><use href="#i-layers"/></svg>شكل الإطار</span><select id="frm"></select></label>
            <div class="fld ifld"><span class="ir-l"><svg class="i" aria-hidden="true"><use href="#i-look"/></svg>لون الإطار</span><div class="swrow"><div class="sw" id="sw"></div><input type="color" id="accc" value="#1F4E79" aria-label="لون مخصص" title="لون مخصص"></div></div>
            <div class="irow2">
              <label class="fld ifld"><span>استدارة الحواف</span><select id="rad"></select></label>
              <label class="row irow-inline"><span>شريط متدرج</span><input type="checkbox" id="grad" role="switch"></label>
            </div>
          </div>
        </div>

        <div class="isec">
          <div class="isec-h">تخصيص مستقل حسب نوع التقرير</div>
          <div class="igrp igrp-pad">
            <small class="hint">تُحفظ هذه الاختيارات لكل قالب، وتبقى مستقلة عن بقية الأنواع.</small>
            <label class="fld ifld"><span class="ir-l">إطار هذا النوع</span><select id="tplFrame">
              <option value="auto">حسب الإعداد العام</option><option value="slate">رسمي داكن</option><option value="teal">أخضر مزرق</option><option value="festive">احتفالي ملوّن</option><option value="geo">هندسي</option><option value="soft">ناعم</option><option value="nafs">أبيض (نافس)</option><option value="tasks">قالب التوثيق</option><option value="plc">قالب مجتمعات التعلم</option><option value="form">استمارة رسمية</option><option value="card">بطاقة النشاط</option>
            </select></label>
            <label class="fld ifld"><span class="ir-l">لون الإطار لهذا النوع</span><input id="tplAccent" type="color" value="#1F4E79" aria-label="لون الإطار الخاص بهذا النوع"></label>
            <div class="irow2">
              <label class="fld ifld"><span>حجم النص</span><select id="tplFontScale"><option value="0.9">أصغر</option><option value="1">عادي</option><option value="1.1">أكبر</option></select></label>
              <label class="fld ifld"><span>حجم العناوين</span><select id="tplTitleScale"><option value="0.9">أصغر</option><option value="1">عادي</option><option value="1.1">أكبر</option></select></label>
            </div>
            <button class="sm" type="button" id="tplReset">إعادة مظهر هذا النوع للافتراضي</button>
          </div>
        </div>

        <div class="isec">
          <div class="isec-h">الخط والأحجام</div>
          <div class="igrp igrp-pad">
            <div class="fonts" id="fonts"></div>
            <div class="irow2">
              <label class="fld ifld"><span class="ir-l"><svg class="i" aria-hidden="true"><use href="#i-type"/></svg>حجم الخط</span><select id="fs"></select></label>
              <label class="fld ifld"><span>حجم العناوين</span><select id="ts"></select></label>
            </div>
          </div>
        </div>

        <details class="iacc"><summary><span class="ir-l"><svg class="i" aria-hidden="true"><use href="#i-school"/></svg>شعار المدرسة</span></summary>
          <div class="igrp">
            <label class="irow row"><span class="ir-l">إظهار الشعار في الترويسة</span><input type="checkbox" id="slogo" role="switch"></label>
            <div class="igrp-pad ibtns">
              <button class="sm" id="logoBtn" type="button">رفع شعار المدرسة</button>
              <button class="sm" id="logoRm" type="button">إزالة الشعار</button>
            </div>
          </div>
        </details>

        <p class="legal">أداة مستقلة وغير رسمية، ليست تابعة لوزارة التعليم. بيانات التقرير تُحفظ محلياً، وتُرسل الشواهد إلى التخزين السحابي فقط عند اختيار الرفع السحابي.</p>
      </div>
    </div>
  </aside>`;

  if (!script || !script.parentNode) {
    throw new Error('Unable to insert the customization panel.');
  }

  script.insertAdjacentHTML('beforebegin', panel);
  script.parentNode.removeChild(script);
})();
