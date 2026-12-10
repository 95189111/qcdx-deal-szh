// 常见纠纷按“遇到什么问题”和“想怎么办”分别识别，方便连续追问举证、运费或退货。
const disputes = [
  {
    matches: /划痕|掉漆|描述不[符同一]|货不对[板版]|成色不[符同一]|色差|说好.{0,12}(全新|九成新)|翻新|新旧不符|与.{0,6}描述.{0,4}不/,
    reason: '实物与描述不符',
    evidence: '把商品页关于成色、颜色或型号的描述截下来，再拍实物全貌和不一致的细节。两张图能对上同一个部位，会比只写“货不对板”更容易说明问题。',
  },
  {
    matches: /漏发|少发|缺件|缺少|少了|配件不齐|只收到主机|没[有给寄送带发].{0,5}(充电器|配件|附件)|少.{0,3}(一只|一本|一根|一件)|发错|错发|型号不对|版本不对/,
    reason: '缺少配件或物品',
    evidence: '把实际收到的物品和配件摆在一起拍照，再附上商品清单或卖家承诺包含哪些东西的聊天截图。写清楚少了哪一件，或收到的是哪个型号。',
  },
  {
    matches: /破损|摔坏|压坏|碎[了裂屏]|裂[纹开了]|包装.{0,4}(破|坏)|运输.{0,3}损|湿了/,
    reason: '收到时有破损',
    evidence: '先保留包装，拍下外包装、物品全貌和破损位置。如果是邮寄交付，再加一张签收或物流记录，注明发现破损的时间。',
  },
  {
    matches: /故障|不能用|不能开机|开不了机|无法开机|失灵|坏了|质量|充不进|没声音|不通电|断连|功能.{0,5}(问题|异常)|黑屏|不亮/,
    reason: '商品有质量或功能问题',
    evidence: '写清楚哪个功能异常、在什么操作后出现，再附故障提示或测试画面的照片，以及卖家对这个功能的原描述。',
  },
  {
    matches: /没收到货|未收[到货]|没拿到|没发货|不发货|未发货|虚假发货|未交付|未交货|物流不动|签收.{0,8}(没|未)|没.{0,4}收到.{0,2}(商品|包裹|快递)/,
    evidence: '先确认约定的是面交还是邮寄。面交可以附约定时间、地点和未完成交接的聊天截图；邮寄可以附物流轨迹或签收记录，并说明自己是否实际收到了货。',
  },
  {
    matches: /运费|邮费|到付|寄回.{0,4}(费用|谁付)|谁.{0,4}(付邮|付运费)/,
    evidence: '先看双方是否约定过运费。把相关聊天截图、寄件凭条和实际运费放在一起，写明是哪一程运费、由谁垫付、希望怎么分担。',
  },
  {
    matches: /不回|失联|拉黑|态度|辱骂|骂人|威胁|骚扰|拒绝沟通|联系不上|不理我/,
    evidence: '保留能看出上下文和日期的聊天截图，写清你上次联系对方的时间、已经尝试过什么，以及现在希望对方如何处理。',
  },
  {
    matches: /反悔|不想要|买错|拍错|不合适|不合身|太[大小]|尺码|尺寸/,
    evidence: '如果是买错或不合适，可以按实际情况填写退货原因。如果卖家给出的尺寸与实物不同，可以一起提交商品页标注和带尺子测量的照片。',
  },
  {
    matches: /调包|掉包|退回.{0,8}(不同|不对|损坏)|买家.{0,6}(拒收|爽约|放鸽子)/,
    evidence: '作为卖家，可以提供交付前和退回后的实物对比、配件清单或序列号局部照片，再附交接约定。请说明是哪里不同，以及你希望平台协助核对什么。',
  },
]

const findDispute = text => disputes.find(item => item.matches.test(text))
const returnPath = '打开「个人中心 → 我买到的」，找到这次订单里的商品，点「申请退货」，选择理由后提交。'
const complaintPath = '点「提交纠纷反馈」，写下发生了什么，在「我的诉求」中说明希望怎样解决，再附上相关图片。'

function returnStatus(order) {
  if (order?.returnInfo?.status === '已退货') {
    return '这笔订单的这件商品已退货，退货理由是“' + order.returnInfo.reason + '”。审核通过时已恢复可售；以后即使再次成交，原订单也会保留退货记录。'
  }
  if (order) return '这笔订单里的「' + order.product.title + '」还没有已通过的退货记录。' + returnPath
  return '要查具体一笔退货，请从「我买到的」找到那件商品，点对应订单的「平台客服」。'
}

function caseProgress(ctx) {
  if (!ctx.hasCase) return '这段会话还没有已登记的纠纷反馈。' + complaintPath
  const number = ctx.caseId ? '（' + ctx.caseId + '）' : ''
  return '这段会话的工单' + number + '目前是「' + (ctx.caseStatus || '已登记') + '」。打开工单可以核对问题、诉求和凭证。登记保存在当前浏览器，退货要在购买记录里单独申请。'
}

function evidenceReply(ctx, issue) {
  const guidance = issue?.evidence || '可以用商品描述截图、实物照片、买卖双方的聊天或交付记录说明问题。'
  const count = ctx.hasCase ? '这份工单已附 ' + (ctx.evidenceCount || 0) + ' 张图片。' : ''
  return count + guidance + (ctx.hasCase ? ' 可以在工单详情中点「补充凭证」。' : ' 登录后点「提交纠纷反馈」即可选图。') + ' 每个工单支持 JPG、PNG、WebP，共 4 张以内，每张不超过 5 MB。'
}

export function supportReply(question, ctx = {}) {
  const text = String(question ?? '').normalize('NFKC').trim()
  const order = ctx.order
  const product = order?.product || ctx.product
  const previous = ctx.previousQuestion || ''
  const recent = ctx.recentQuestions || []
  const currentIssue = findDispute(text)
  const related = currentIssue || [previous, ...recent.slice(-4).reverse(), ctx.issueText || '']
    .map(findDispute).find(Boolean)

  if (/我的诉求|诉求.{0,4}(写了|是什么|填了)|我.{0,6}(反馈|登记|提交)了什么/.test(text)) {
    if (ctx.hasCase && ctx.issueText && ctx.caseRequest) return '最近这份工单登记的问题是“' + ctx.issueText + '”，你的诉求是“' + ctx.caseRequest + '”。你可以在工单详情中查看或补充图片凭证。'
    if (ctx.hasCase) return caseProgress(ctx)
    return '这里还没有登记诉求。' + complaintPath
  }
  if (/退货地址|寄[去回]哪|退回.{0,3}(哪里|地址)|退货单号|填.{0,5}运单号/.test(text)) {
    return '本站在「我买到的」完成模拟退货。演示不会生成真实寄件地址或物流单号。如果争议涉及实际交接地点或邮费，可以提交双方约定的聊天截图。'
  }
  if (/删除.{0,6}(订单|购买记录)|购买记录.{0,3}(删|不见)|找不到.{0,4}(订单|购买记录)/.test(text)) {
    return '先确认站点、浏览器和登录账号，再看「个人中心 → 我买到的」。已经删除的购买记录不会再出现在列表里；如果仍需说明交易问题，可以从普通咨询提交工单。'
  }
  if (/验证码|被骗|钓鱼|私下转账|私下.{0,4}付|站外.{0,4}(付|转)|保证金|解冻金|链接.{0,5}(付款|退款)/.test(text)) {
    return '本站交易和退款都是模拟流程，不需要另行转账、交保证金或提供验证码。请保留对方的要求和聊天截图，遮住支付账号等个人信息后提交纠纷反馈。'
  }
  if (/隐私|谁能看|别人能.{0,3}看|(?:换|另一个|另一台).{0,4}(手机|电脑|设备|浏览器)|清缓存|记录.{0,3}不见/.test(text)) {
    return '工单和凭证保存在提交时使用的浏览器里，按登录账号区分。请用同一浏览器、同一站点和账号查看；上传前可以遮住手机号、地址和支付信息。'
  }
  if (/凭[证据]|证据|举证|上传|截图|拍[照什]|怎么拍|拍哪|附件|视频|格式|几张|多大|能传|材料|如何证明/.test(text)) {
    return evidenceReply(ctx, related)
  }
  if (/仅退款|只退款|不退货.{0,4}退款|退款不退货|部分退款|差价|赔偿|赔付|补偿|补发|换货|维修/.test(text)) {
    return '如果希望补发、换货、部分退款或补偿，可以把具体方案和金额写进「我的诉求」，供双方核对。' +
      (related ? related.evidence : '这类诉求登记后不会自动执行。') + ' 平台演示里能直接办理的是已购商品退货。'
  }
  if (/退款.{0,6}(到账|到[哪帐账]|多久|几天|没收到|没退|金额|多少)|钱.{0,6}(没到|退到|退哪|没退)|退.{0,3}(多少[钱元]|到银行卡)|扣款|原路退/.test(text)) {
    const amount = Number.isFinite(order?.total) ? '这件商品在该订单的小计为 ¥' + order.total + '。' : ''
    return amount + '这里使用模拟收银台，审核结果记在「我买到的」，没有实际银行卡或钱包的资金划转。' + (order ? returnStatus(order) : '')
  }
  if (/(退货|退款|售后).{0,6}(进度|状态|通过|成功|好了吗|审到)|退[了完]吗|审核多久|多久.{0,4}(通过|审核)/.test(text)) {
    return returnStatus(order)
  }
  if (/工单|受理|登记了吗|反馈.{0,5}(进度|记录|状态)|处理到哪|什么进度|我的投诉/.test(text)) {
    if (/怎么(开|提交)|新建|如何(申请|开)|我要(提交|开)/.test(text)) return complaintPath
    return caseProgress(ctx)
  }
  if (/拒.{0,3}(退|处理)|不给退|不同意|投诉|纠纷|介入|申诉|举报|人工|商家.{0,4}问题|卖家有意见|买家.{0,5}(纠缠|调包|掉包)/.test(text)) {
    return (related?.evidence || '先记下订单、双方的约定和分歧点。') + ' ' + complaintPath +
      ' 这里会生成可查看的本地工单，自动客服不会替任何一方判责。'
  }
  if (/哪个原因|选.{0,5}(原因|理由)|(?:原因|理由).{0,5}(怎么|如何|填|选)/.test(text)) {
    const discussion = [text, previous, ...recent.slice(-4), ctx.issueText].join(' ')
    let reason = related?.reason
    if (/发错|错发|版本不对|型号不对|尺码|不合身/.test(discussion)) reason = '型号、尺寸或版本不合适'
    if (/反悔|不想要|买错|拍错/.test(discussion)) reason = '买错了或不再需要'
    return reason ? '按你提到的情况，可以选「' + reason + '」，再补一句实际遇到的问题。' : '请按实际情况选，比如破损、缺少配件、与描述不符或买错。都不合适时选「其他原因」，并填写具体说明。'
  }
  if (/重新[上下]架|恢复在售|重新.{0,3}(卖|购买)|再次购买|还能卖|退.{0,5}再卖/.test(text)) {
    return '模拟退货通过后，这件商品会自动恢复在售，买家可以再次购买。每次成交独立记账，旧订单的退货记录不会改动新订单。'
  }
  if (/退货|退款|怎么退|想退|我要退|退一下|退回|售后|退掉|退这[个件]|无理由/.test(text)) {
    return (order?.returnInfo ? returnStatus(order) : returnPath + ' 通过本地模拟审核后，这件商品重新上架。') +
      (currentIssue ? ' ' + currentIssue.evidence : '')
  }
  if (currentIssue) return currentIssue.evidence + ' ' + complaintPath
  if (/进度|怎么样了|处理了吗|到哪一步|然后呢|下一步|接下来|怎么处理|怎么办/.test(text)) {
    if (/退货|退款/.test(previous)) return returnStatus(order)
    return ctx.hasCase ? caseProgress(ctx) : (related ? related.evidence + ' ' : '') + complaintPath
  }
  if (/订单号|订单.{0,4}(信息|详情|金额|在哪)|哪笔订单|哪件商品|商家是谁|卖家是谁/.test(text)) {
    if (order) return '当前关联订单 ' + order.orderId + '，商品是「' + order.product.title + '」，这件商品的小计为 ¥' + order.total + '。'
    return (product ? '当前咨询的是「' + product.title + '」，卖家是' + product.seller.nickname + '。' : '') + '要关联订单，请从「我买到的」进入对应商品的「平台客服」。'
  }
  if (/价格|便宜|议价|成色|地点|面交|砍价|在哪里取/.test(text)) {
    if (!product) return '如果是问某件商品，先在详情页点「联系卖家」询问价格、成色或面交地点；遇到约定不一致再来反馈。'
    return '「' + product.title + '」页面标价 ¥' + product.price + '，标注' + product.condition + '，交易地点是' + product.location + '。具体议价和见面时间可在「联系卖家」里沟通。'
  }
  if (/你好|您好|在吗|谢谢|感谢/.test(text)) return '我在。你可以说说是哪件商品、双方原来怎么约定、现在遇到了什么问题。'
  return '你希望解决的是货物本身的问题、交付分歧，还是退货进度？可以直接告诉我，比如“卖家说配件齐全，但我只收到主机”，我会按情况说明下一步。'
}
