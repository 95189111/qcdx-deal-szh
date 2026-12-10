<template>
  <footer class="footer">
    <div class="container">
      <div class="footer-content">
        <section class="about">
          <h2>关于我们</h2>
          <p>校园二手商品交易平台，为在校师生提供便捷的二手物品交易服务。</p>
        </section>
        <section>
          <h2>帮助中心</h2>
          <router-link :to="{ name: 'platform-support' }">平台客服与交易纠纷</router-link>
          <router-link to="/publish">如何发布商品</router-link>
          <details>
            <summary>交易安全保障</summary>
            <p>建议在校内公共场所当面验货，确认物品情况后再付款。</p>
          </details>
          <details>
            <summary>常见问题解答</summary>
            <p>在商品列表中选择分类，或输入商品名称即可查找闲置物品。</p>
          </details>
        </section>
        <section>
          <h2>联系方式</h2>
          <a href="mailto:contact@qcdx-deal.com">contact@qcdx-deal.com</a>
          <a href="tel:4001234567">400-123-4567</a>
        </section>
        <section>
          <h2>关注我们</h2>
          <p>微信 · 微博 · 知乎</p>
        </section>
      </div>
      <p class="copyright">© 2024 校园二手商品交易平台 版权所有</p>
    </div>
  </footer>
</template>

<style scoped>
.footer {
  font-family: var(--font-ui);
  color: #b5c3d6;
  background: #0f1a2a;
  border-top: 1px solid #2c3b52;
}
.footer-content {
  display: grid;
  grid-template-columns: 1.45fr 1fr 1fr .8fr;
  gap: clamp(20px, 4vw, 60px);
  padding: 34px 0 26px;
}
h2 { margin: 0 0 10px; font-family: var(--font-editorial); font-size: 17px; font-weight: 600; line-height: 1.45; letter-spacing: .045em; color: #ecf1f8; }
.about h2 { font-size: 18px; }
p, a, details { margin: 0; font-size: 14px; line-height: 1.8; }
.about p, details p { max-inline-size: 28em; text-wrap: pretty; }
a { display: table; color: inherit; text-decoration: none; }
summary { cursor: pointer; }
a:hover, summary:hover { color: #a9caff; }
details p { margin-top: 5px; color: #d2deee; }
.copyright { border-top: 1px solid #28384c; padding: 12px 0 17px; font-size: 12px; color: #a1b2c9; }
@media (max-width: 760px) {
  .footer-content { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 19px 14px; }
  a { overflow-wrap: anywhere; }
}
</style>
