import { productFactReply } from './sellerProductFacts.js'

const delivery = /快递|发货|寄送|邮寄|包邮|邮费|运费|配送|送货|到付|顺丰|邮到|能寄|能发到/
const shippingFee = /包邮|邮费|运费|到付|谁(?:出|付|承担)|多少钱/
const meeting = /面交|自提|自取|碰面|当面|见面|取货|校区|地点|位置|在哪|怎么走/
const when = /几点|哪天|今天|今晚|明天|后天|周[一二三四五六日末]|星期|什么时候|多久|几天|上午|下午|晚上|[\d一二两三四五六七八九十]+点/
const bargaining = /价格|价钱|便宜|贵|少[点一]|优惠|小?刀|议价|打折|折扣|最低|底价|让[点一]|还价|讲价|出价|预算/
const returns = /退货|退款|换货|退换|售后|退钱|能退|可以退|想退|怎么退|退回|无理由/
const complaints = /投诉|举报|纠纷|争议|介入|平台客服|转人工|赔偿|索赔|不给退|拒绝退|协商不了|协商不成|不理我/
const defects = /货不对[版板]|描述不符|和.{0,8}(?:描述|图片|说的).{0,4}(?:不符|不一[致样])|(?:收到|到手).{0,12}(?:坏|破|缺|少|损)|缺件|少[件发]|漏发|发错|发漏|用不了|开不了机/
const pricing = /原价|买来多少钱|买的时候多少钱|买的时候多少|多少钱买的/
const genericFollowup = /^(?:那|那么|然后)?(?:具体(?:一点|点)?|怎么办|这个呢|怎么(?:办|弄)|谁(?:出|付|承担)|多少钱|多少|可以吗|行吗|多久|要多久|啥时候|哪儿|在哪|还有呢|能说详细点吗|电子的呢|纸质的呢)[啊呀嘛呢吧咧]*[?!。]*$/
const supportStep = '可以点「平台客服」，写下这件商品遇到的问题和希望怎么处理，并提交相关凭证。'
const returnStep = '打开「个人中心 → 我买到的」，找到这件商品，点「申请退货」并选择原因。'

export function sellerGreeting(product) {
  if (product.status === '已售出') return '同学你好，这件已经卖掉啦。要问商品情况或者订单售后，都可以说。'
  return '同学你好，是想问「' + product.title + '」吗？'
}

function offerAmount(text) {
  const match = text.match(/(?:预算|出价|我出|想出|能出|最多给|我给)\s*(?:是|到)?\s*[¥￥]?\s*(\d+(?:\.\d+)?)/)
    || text.match(/(\d+(?:\.\d+)?)\s*(?:元|块钱|块)?[\s,]*(?:你看)?(?:行[吗不]|可以[吗不]|能卖|能出|出吗|拿吗|卖[吗不]|怎么样|如何)/)
    || text.match(/^(?:那|要不)?\s*[¥￥]?\s*(\d+(?:\.\d+)?)\s*(?:元|块钱|块)?\s*(?:呢|吗)?[?!。]?$/)
  return match?.[1]
}

function answer(product, text, previous) {
  const { price, originalPrice, location, condition, description } = product
  const sold = product.status === '已售出'
  const soldReply = '这件已经卖掉啦，谢谢你来问。'
  const followup = genericFollowup.test(text)
  const returnTopic = returns.test(text) || (followup && returns.test(previous))
  const deliveryTopic = delivery.test(text) || (followup && delivery.test(previous))
  const meetingTopic = meeting.test(text) || (when.test(text) && meeting.test(previous))

  if (complaints.test(text) || (followup && complaints.test(previous))) return supportStep
  if (returnTopic && /运费|邮费|谁(?:出|付|承担)/.test(text)) {
    return '退货运费要结合退货原因和双方约定来核对。对费用有分歧的话，' + supportStep
  }
  if (defects.test(text)) return '具体是哪儿和预期不一样？可以拍下实物和问题部位。要退货的话，' + returnStep + ' 有争议时也能找平台客服。'
  if (returnTopic && !/保修|质保|保卡/.test(text)) return returnStep + ' 想说明分歧或补充照片，可以联系平台客服。'
  if (/凭证|证据|上传图片|截图发给谁/.test(text)) return '可以准备商品页、实物细节和沟通截图。' + supportStep
  if (/单号|物流.*(?:到哪|更新|进度|查)|没收到|查快递|签收/.test(text)) return '我这里没有实时物流和快递单号。你可以在平台客服里选订单，说明发货约定和收货情况。'
  if (deliveryTopic) {
    const statedTerms = String(description || '').split(/[，,。！？；;\n]/).find(part => /(?:包邮|到付|仅.{0,2}自[取提]|不.{0,2}邮寄|运费.{0,6}(?:元|承担)|发(?:顺丰|中通|圆通)|\d+\s*天内发货)/.test(part))
    if (statedTerms) return '我在商品说明里写的是「' + statedTerms.trim() + '」。其他寄送细节还要确认。'
    if (shippingFee.test(text)) return '我这边还没约定包邮或到付，具体费用需要先确认。商品页留的交易地点是' + location + '。'
    if (when.test(text) || /催|到货/.test(text)) return '具体发货时间、到货天数还没定，别按预计时间直接跑一趟。'
    return sold ? '这件已经售出。如果你问的是已经买下的订单，寄送安排需要按那笔订单核对。'
      : '商品页留的是' + location + '，有没有快递、用哪家快递，目前还没约定。'
  }
  if (/预约|留[一给下]|预留|预[订定]|定金|订金/.test(text)) return sold ? soldReply : '这件现在还在售。聊天里的预约不会锁定商品，成交状态以页面为准。'
  if (/付款|支付|怎么结算|转账|怎么买|如何购买|怎么下单/.test(text)) {
    return sold ? '这件已经售出。已成交的订单可以在个人中心的「我买到的」查看。' : '可以在商品详情里加入购物车，登录后去模拟结算。页面会显示演示二维码。'
  }
  if (/验货|试[骑穿用]|看实物|先试|现场试|当面看/.test(text)) {
    return sold ? soldReply : '交易地点写的是' + location + '。你想试哪一项？见面时间和试用安排还要双方确认。'
  }
  if (pricing.test(text)) return originalPrice == null ? '原价没有登记，目前的挂牌价是 ¥' + price + '。'
    : '我当时填的原价是 ¥' + originalPrice + '，挂牌价是 ¥' + price + '。'

  const offer = offerAmount(text)
  if (offer) {
    if (sold) return soldReply
    if (Number(offer) === Number(price)) return '对，我挂的就是 ¥' + price + '。你还想看看成色，还是想问在哪儿取？'
    return '你是想 ¥' + offer + ' 拿，对吧？我现在挂的是 ¥' + price + '，改价还没定。'
  }
  if (bargaining.test(text) && !/原价|标价|价格(?:是)?多少/.test(text)) return sold ? soldReply : '我挂的是 ¥' + price + '。你心里大概是什么价？'
  if (/多少钱|什么价|几块|啥价|怎么卖|标价|售价|多少[元块]|价格/.test(text) || (followup && bargaining.test(previous))) {
    return sold ? '我当时挂的是 ¥' + price + '，这件已经出了。' : '这件我挂 ¥' + price + '。'
  }
  if (meetingTopic && when.test(text)) return sold ? '这件已经售出。如果你已经买下，具体交接时间还需要另行确认。'
    : '地点写的是' + location + '，具体时段还没约好。你把方便的时间发过来，出发前再确认。'
  if (meetingTopic) return '我留的交易地点是' + location + '。碰面的具体位置和时间还需要确认。'

  const fact = productFactReply(product, text) || (followup && productFactReply(product, previous))
  if (fact) return fact
  if (/成色|几成|新旧|全新|介绍|详情|怎么样|描述|功能正常|故障|使用情况/.test(text)) {
    const detail = String(description || '').split(/[。！？\n]/)[0].trim()
    if (detail.includes(condition)) return detail + '。'
    return '这件是' + condition + '的。' + (detail ? detail + '。' : '')
  }
  if (when.test(text)) return '你问的是当面取货时间，还是寄出和到货时间？'
  if (/还在|还有吗|有货|出了[吗没]|卖[了掉]|在售|能买|可以买|要了|下单/.test(text)) return sold ? soldReply : '还在，页面上这件就是，标价 ¥' + price + '。'
  if (/谢谢|感谢/.test(text)) return '不客气，同学！'
  if (/^(?:你好|您好|在吗|哈[啰喽]|hello|hi)[呀啊吗?!\s]*$/i.test(text)) return sellerGreeting(product)
  return ''
}

export function sellerReply(product, question, previousQuestion = '') {
  const text = String(question || '').normalize('NFKC').trim()
  const previous = String(previousQuestion || '').normalize('NFKC').trim()
  // 买家有时一次问两个问题，保留最多两个不同的答复。
  const parts = text.split(/[?;。\n]+|,\s*(?=另外|还有|能包邮|能邮寄|能面交|在哪|可以自取|运费|成色|能便宜|多少钱)/)
  const answers = []
  for (const part of parts) {
    const reply = answer(product, part.trim(), previous)
    if (reply && !answers.includes(reply)) answers.push(reply)
    if (answers.length === 2) break
  }
  return answers.join('\n') || '你是想问商品细节、价格，还是这笔交易怎么处理？比如可以直接问“有使用痕迹吗”或“退货怎么申请”。'
}
