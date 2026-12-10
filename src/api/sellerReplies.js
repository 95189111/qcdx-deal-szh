export function sellerGreeting(product) {
  if (product.status === '已售出') return '同学你好，这件已经卖掉啦。想了解它之前的成色，也可以问我。'
  return '同学你好，是想问「' + product.title + '」吗？'
}

export function sellerReply(product, question) {
  const text = question.normalize('NFKC').trim()
  const { price, originalPrice, location, condition, description } = product
  const sold = product.status === '已售出'
  const soldReply = '这件已经卖掉啦，谢谢你来问。'

  if (/原价|买来多少钱|买的时候多少钱/.test(text) && originalPrice != null) {
    return '我发布时填的原价是 ¥' + originalPrice + '，挂牌价是 ¥' + price + '。'
  }

  // 数字报价和“那 40 呢”这样的简短追价都按买家的出价理解。
  const offer = text.match(/(?:预算|出价|我出|想出|能出|最多给)\s*(?:是|到)?\s*[¥￥]?\s*(\d+(?:\.\d+)?)/)
    || text.match(/(\d+(?:\.\d+)?)\s*(?:元|块钱|块)?[\s,，]*(?:你看)?(?:行[吗不]|可以[吗不]|能卖|能出|出吗|怎么样|呢|如何)/)
    || text.match(/^(?:那|要不)?\s*[¥￥]?\s*(\d+(?:\.\d+)?)\s*(?:元|块钱|块)?\s*[?！!。]?$/)
  if (offer) {
    if (sold) return soldReply
    if (Number(offer[1]) === Number(price)) return '对，我挂的就是 ¥' + price + '。你还想看看成色，还是想问在哪儿取？'
    return '你是想 ¥' + offer[1] + ' 拿，对吧？我现在挂的是 ¥' + price + '，改价还没定。'
  }
  if (/便宜|贵|少[点一]|优惠|刀|议价|打折|折扣|最低|让[点一]|还价|讲价/.test(text)) {
    return sold ? soldReply : '我挂的是 ¥' + price + '。你心里大概是什么价？'
  }
  if (/价格|标价|售价|多少钱|什么价|怎么卖|多少[元块]|什么价格/.test(text) && !/运费|邮费/.test(text)) {
    return sold ? '我当时挂的是 ¥' + price + '，这件已经出了。' : '这件我挂 ¥' + price + '。'
  }
  if (/包邮|快递|邮寄|运费|邮费|发货/.test(text)) {
    return sold ? soldReply : '运费和邮寄方式还没定，我发商品时留的交易地点是' + location + '。'
  }
  if (/地点|位置|自提|自取|面交|取货|见面|校区|在哪|哪里取|哪儿取/.test(text)) {
    return sold ? soldReply : '我留的交易地点是' + location + '。你一般什么时候方便过来？'
  }
  if (/几点|明天|周[一二三四五六日末]|星期|什么时候|方便过来/.test(text)) {
    return sold ? soldReply : '具体时间还没定。你可以把方便的时段发过来，碰面前再确认。'
  }
  if (/成色|几成|新旧|全新|划痕|磨损|磕碰|瑕疵|用过|多久|配件|电池|配置|型号|介绍|详情|尺寸|大小|功能|质量|笔记|划线|版本|第几版|几册|几本|包装|充电器|描述|使用情况/.test(text)) {
    const details = description?.trim().split(/(?<=[。！？\n])/).filter(Boolean) || []
    const keywords = text.match(/电池|充电器|配件|包装|尺寸|划痕|磕碰|笔记|版本/g) || []
    const detail = details.find(sentence => keywords.some(word => sentence.includes(word))) || details[0]
    if (detail?.includes(condition)) return detail
    return '这件是' + condition + '的。' + (detail || '其他使用细节我还没写。')
  }
  if (/还在|还有吗|有货|出了[吗没]|卖[了掉]|在售|能买|可以买|要了|下单/.test(text)) {
    return sold ? soldReply : '还在，页面上这件就是，标价 ¥' + price + '。'
  }
  if (/谢谢|感谢/.test(text)) return '不客气，同学！'
  if (/你好|您好|在吗|哈[啰喽]|hello/i.test(text)) return sellerGreeting(product)
  return '这个细节我发布时没写清楚，暂时还说不准。'
}
