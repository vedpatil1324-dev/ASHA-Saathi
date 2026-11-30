/*
 * ASHA Saathi — tiny template engine.
 *
 * Template syntax (inside <template id="app-template">):
 *   {{ path.to.value }}                text or attribute value
 *   <sc-if value="{{ flag }}"> … </sc-if>
 *   <sc-for list="{{ items }}" as="it"> … </sc-for>
 *   onClick="{{ fn }}"  onEnter="{{ fn }}"  onInput="{{ fn }}"   event handlers (onEnter/onInput get the input's text)
 *
 * Every render builds a fresh tree and then "morphs" the live DOM to match it,
 * so scroll positions, focused inputs and running CSS animations survive
 * the frequent re-renders of the live transcript.
 */
(function (root) {
  "use strict";

  var HOLE = /\{\{\s*([\w.]+)\s*\}\}/g;
  var ONE = /^\s*\{\{\s*([\w.]+)\s*\}\}\s*$/;

  function lookup(scopes, path) {
    var parts = path.split(".");
    if (parts[0] === "true") return true;
    if (parts[0] === "false") return false;
    var v;
    for (var i = scopes.length - 1; i >= 0; i--) {
      if (scopes[i] && Object.prototype.hasOwnProperty.call(scopes[i], parts[0])) { v = scopes[i][parts[0]]; break; }
    }
    for (var j = 1; j < parts.length; j++) { if (v == null) return v; v = v[parts[j]]; }
    return v;
  }

  function fill(str, scopes) {
    return str.replace(HOLE, function (m, p) { var v = lookup(scopes, p); return v == null ? "" : String(v); });
  }

  // ---------- build a detached tree from the template ----------
  function build(node, scopes, parent) {
    if (node.nodeType === 3) { parent.appendChild(document.createTextNode(fill(node.nodeValue, scopes))); return; }
    if (node.nodeType !== 1) return;
    var name = node.localName;
    if (name === "sc-if") {
      var m = ONE.exec(node.getAttribute("value") || "");
      if (m && lookup(scopes, m[1])) for (var a = 0; a < node.childNodes.length; a++) build(node.childNodes[a], scopes, parent);
      return;
    }
    if (name === "sc-for") {
      var lm = ONE.exec(node.getAttribute("list") || "");
      var as = node.getAttribute("as");
      var list = (lm && lookup(scopes, lm[1])) || [];
      for (var k = 0; k < list.length; k++) {
        var sc = {}; sc[as] = list[k];
        var next = scopes.concat([sc]);
        for (var b = 0; b < node.childNodes.length; b++) build(node.childNodes[b], next, parent);
      }
      return;
    }
    var el = node.namespaceURI === "http://www.w3.org/2000/svg"
      ? document.createElementNS(node.namespaceURI, name)
      : document.createElement(name);
    for (var i = 0; i < node.attributes.length; i++) {
      var at = node.attributes[i];
      var low = at.name.toLowerCase();
      if (low === "onclick" || low === "onenter" || low === "oninput") {
        var hm = ONE.exec(at.value);
        el["__" + low] = hm ? lookup(scopes, hm[1]) : null;
        continue;
      }
      el.setAttribute(at.name, fill(at.value, scopes));
    }
    for (var c = 0; c < node.childNodes.length; c++) build(node.childNodes[c], scopes, el);
    parent.appendChild(el);
  }

  // ---------- morph live DOM (a) into the new tree (b) ----------
  function sameKind(a, b) {
    return a.nodeType === b.nodeType && (a.nodeType !== 1 || (a.localName === b.localName && a.getAttribute("data-key") === b.getAttribute("data-key")));
  }

  function morphAttrs(a, b) {
    var i;
    for (i = a.attributes.length - 1; i >= 0; i--) {
      var n = a.attributes[i].name;
      if (!b.hasAttribute(n)) a.removeAttribute(n);
    }
    for (i = 0; i < b.attributes.length; i++) {
      var at = b.attributes[i];
      if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value);
    }
    a.__onclick = b.__onclick;
    a.__onenter = b.__onenter;
    a.__oninput = b.__oninput;
  }

  function morphChildren(a, b) {
    var ai = 0;
    var bk = Array.prototype.slice.call(b.childNodes);
    for (var i = 0; i < bk.length; i++) {
      var nb = bk[i];
      var na = a.childNodes[ai];
      if (!na) { a.appendChild(nb); ai++; continue; }
      if (!sameKind(na, nb)) { a.replaceChild(nb, na); ai++; continue; }
      if (na.nodeType === 3) { if (na.nodeValue !== nb.nodeValue) na.nodeValue = nb.nodeValue; ai++; continue; }
      morphAttrs(na, nb);
      morphChildren(na, nb);
      ai++;
    }
    while (a.childNodes.length > ai) a.removeChild(a.lastChild);
  }

  /**
   * mount(rootEl, templateEl, app) — app must have renderVals() and set app.onChange.
   */
  function mount(rootEl, templateEl, app) {
    var pending = false;
    function render() {
      pending = false;
      var vals = app.renderVals();
      var frag = document.createElement("div");
      var kids = templateEl.content.childNodes;
      for (var i = 0; i < kids.length; i++) build(kids[i], [vals], frag);
      morphChildren(rootEl, frag);
      // Chat-style areas marked data-stick="bottom" follow new messages.
      var sticky = rootEl.querySelectorAll('[data-stick="bottom"]');
      for (var j = 0; j < sticky.length; j++) {
        var el = sticky[j];
        if (el.__lastH !== undefined && el.scrollHeight > el.__lastH) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
        el.__lastH = el.scrollHeight;
      }
    }
    app.onChange = function () {
      if (pending) return;
      pending = true;
      (root.requestAnimationFrame || setTimeout)(render);
    };
    rootEl.addEventListener("click", function (ev) {
      var t = ev.target;
      while (t && t !== rootEl) {
        if (typeof t.__onclick === "function") { t.__onclick(ev); return; }
        t = t.parentNode;
      }
    });
    rootEl.addEventListener("keydown", function (ev) {
      var t = ev.target;
      if (ev.key === "Enter" && typeof t.__onenter === "function") {
        ev.preventDefault();
        var text = (t.value || "").trim();
        if (text) { t.value = ""; t.__onenter(text); }
      }
    });
    rootEl.addEventListener("input", function (ev) {
      var t = ev.target;
      if (typeof t.__oninput === "function") t.__oninput(t.value || "");
    });
    render();
    return { render: render };
  }

  root.SaathiEngine = { mount: mount, lookup: lookup };
})(window);
