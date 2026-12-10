// 询问方式与可用证据分开：问“能用多久”不能拿“电池效率 95%”当作续航时长。
const topics = [
  { ask: /续航|待机|充一次.*(?:能用|多久)/, find: /续航|待机|充一次/, name: '充电后能用多久' },
  { ask: /循环次数|循环了?多少次/, find: /循环.{0,6}\d+\s*次|\d+\s*次循环/, name: '电池循环次数' },
  { ask: /电池|健康度/, find: /电池|健康度/, name: '电池情况' },
  { ask: /容量|存储|硬盘|多大内存|多少(?:g|升|l)\b/i, find: /容量|存储|内存|\d+\s*(?:gb?|tb|升|l)\b/i, name: '容量' },
  { ask: /插卡|蜂窝|wifi|网络版/i, find: /插卡|蜂窝|wi-?fi|网络版/i, name: '联网版本' },
  { ask: /兼容|适配|支持.*(?:系统|设备)|能.*连.*(?:电脑|手机)|蓝牙/, find: /兼容|适配|支持.{0,12}(?:系统|设备)|蓝牙/i, name: '设备兼容性' },
  { ask: /充电器|充电头|数据线|包装盒|配件|附件|表带|配什么|带什么/, find: /包装盒|充电器|充电头|数据线|配件|表带|附件/, name: '随附配件' },
  { ask: /轴体|什么轴|青轴|红轴/, find: /红轴|青轴|茶轴|黑轴|银轴|磁轴|光轴/, name: '键盘轴体' },
  { ask: /多少键|几键|多少个键/, find: /\d+\s*键/, name: '按键数量' },
  { ask: /背光|灯光|带灯|亮灯/, find: /背光|灯光|无光|带灯/, name: '灯光' },
  { ask: /isbn|书号/i, find: /isbn|97[89][-\d ]{10,16}/i, name: '书号' },
  { ask: /第几版|哪个版|哪一版|版本|出版社/, find: /第[零一二三四五六七八九十\d]+版|出版社|\d{4}年?版/, name: '版次和出版社' },
  { ask: /笔记|划[线过]|画[线过]|涂写|字迹|写过|做过/, find: /笔记|划线|画线|涂写|字迹|做过|未使用/, name: '书内的笔记和划线' },
  { ask: /几[册本]|全套|缺[书册页]|第几册/, find: /\d+\s*[-至~]\s*\d+\s*册|[一二三四五六七八九十\d]+\s*[册本]|全套|缺页/, name: '册数和完整性' },
  { ask: /答案|解析|真题|视频课|习题/, find: /答案|解析|真题|视频课|习题/, name: '配套学习资料' },
  { ask: /尺[寸码]|[几多]大码|什么码|大小|长宽|胸围|衣长|身高|多长|多宽/, find: /[xsml]+\s*码|\d+\s*(?:厘米|cm|毫米|mm|寸)|长[宽高]\d/i, name: '尺寸' },
  { ask: /颜色|什么色|色差/, find: /黑色|白色|蓝色|绿色|灰色|粉色|红色|米色|银色|色差/, name: '颜色' },
  { ask: /刹车|车闸|制动/, find: /刹车|车闸|制动/, name: '刹车情况' },
  { ask: /变速|挡位|档位/, find: /变速|档位|挡位/, name: '变速情况' },
  { ask: /耗电|多少瓦|功率/, find: /耗电|功率|\d+\s*(?:瓦|kw|w)\b/i, name: '功率和耗电' },
  { ask: /制冷|冷冻/, find: /制冷|冷冻/, name: '制冷情况' },
  { ask: /维修过|修过|维修史|拆修|进水|换过/, find: /维修过|修过|维修史|拆修|进水|换过/, name: '维修或进水记录' },
  { ask: /磕碰|磕过|划痕|磨损|痕迹|瑕疵|掉漆|破损|污渍/, find: /磕碰|划痕|磨损|痕迹|瑕疵|掉漆|破损|污渍/, name: '外观痕迹' },
  { ask: /用了?多久|用过多久|买了多久|几个月|穿过|戴过/, find: /(?:用|骑行|戴|穿|买).{0,6}(?:[\d一二两三四五六七八九十]+\s*(?:个?月|次|天|年))/, name: '使用时间或次数' },
  { ask: /发票|小票|开票|购买凭据/, find: /发票|小票|购买凭据/, name: '是否附发票或小票' },
  { ask: /保修|保质|质保|保卡|在保/, find: /保修|保质|质保|保卡|在保/, name: '保修凭据和期限' },
]

export function productFactReply(product, question) {
  const topic = topics.find(item => item.ask.test(question))
  if (!topic) {
    if (/品牌|牌子|型号|哪一款|哪款/.test(question)) return '我挂的商品是「' + product.title + '」。'
    return ''
  }
  const details = String(product.description || '').split(/[，,。！？；;\n]+/).map(part => part.trim()).filter(Boolean)
  const matches = [...details, product.title].filter(value => value && topic.find.test(value))
  if (!matches.length) return '关于' + topic.name + '，我发布时没写具体信息，现在还确认不了。'
  const facts = [...new Set(matches)].slice(0, 2)
  return '我发布时写的是「' + facts.join('，') + '」。'
}
