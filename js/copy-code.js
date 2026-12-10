/**
 * 代码块「复制」按钮 —— 针对 Hexo 的 Prism 输出结构的实现
 *
 * 为什么需要自己写：
 *   next 主题内置的复制按钮在 themes/next/source/js/utils.js 的
 *   registerCopyCode() 里，它只识别 highlight.js 的 DOM 结构：
 *       <figure class="highlight"> … <div class="code"><span class="line">…
 *   而 Hexo 内置的 Prism 高亮输出的是：
 *       <pre class="line-numbers language-xxx"><code class="language-xxx">…
 *   两套结构没有交集，主题自带的按钮既不会生成，点击时也取不到代码文本
 *   （它读的是 .code .line）。
 *
 * 这里为 Prism 结构补一份等价实现，并复用主题自己的
 * .highlight-container / .copy-btn 两个 class，因此外观与主题内置按钮完全一致，
 * 不需要改动主题样式文件。
 */
(function () {
  'use strict';

  var CONFIG = window.CONFIG || {};
  var copyConfig = CONFIG.copycode || {};
  // 主题里 show_result 取值 default / true / false，这里按「真值即显示」处理，
  // 与主题 utils.js 中的判断方式保持一致。
  var showResult = !!copyConfig.show_result;

  function getCodeText(pre) {
    var code = pre.querySelector('code');
    if (!code) return '';
    // 克隆一份并去掉行号容器，避免把行号标记带进剪贴板
    var clone = code.cloneNode(true);
    var rows = clone.querySelector('.line-numbers-rows');
    if (rows && rows.parentNode) rows.parentNode.removeChild(rows);
    return clone.textContent.replace(/\n$/, '');
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    // 回退方案：临时 textarea + execCommand
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.style.top = window.scrollY + 'px';
      ta.style.position = 'absolute';
      ta.style.opacity = '0';
      ta.readOnly = true;
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      ta.readOnly = false;
      var ok = false;
      try {
        ok = document.execCommand('copy');
      } catch (e) {
        ok = false;
      }
      ta.blur();
      document.body.removeChild(ta);
      ok ? resolve() : reject(new Error('copy failed'));
    });
  }

  function setIcon(button, icon) {
    var i = button.querySelector('i');
    if (i) i.className = icon;
  }

  function createButton(pre) {
    if (pre.parentNode && pre.parentNode.classList.contains('highlight-container')) return;

    var box = document.createElement('div');
    pre.parentNode.insertBefore(box, pre);
    box.appendChild(pre);
    box.classList.add('highlight-container');

    var button = document.createElement('div');
    button.className = 'copy-btn';
    button.setAttribute('role', 'button');
    button.setAttribute('aria-label', '复制代码');
    button.setAttribute('title', '复制代码');
    button.innerHTML = '<i class="fa fa-clipboard fa-fw"></i>';
    box.appendChild(button);

    button.addEventListener('click', function (event) {
      event.preventDefault();
      event.stopPropagation();
      copyText(getCodeText(pre)).then(function () {
        if (showResult) setIcon(button, 'fa fa-check fa-fw');
      }, function () {
        if (showResult) setIcon(button, 'fa fa-times fa-fw');
      });
    });

    button.addEventListener('mouseleave', function (event) {
      setTimeout(function () {
        setIcon(event.currentTarget, 'fa fa-clipboard fa-fw');
      }, 300);
    });
  }

  function init() {
    var blocks = document.querySelectorAll('.post-body pre');
    for (var i = 0; i < blocks.length; i++) {
      if (blocks[i].querySelector('code')) createButton(blocks[i]);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
