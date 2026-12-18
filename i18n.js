// 中英切换：点导航里的 EN / 中文，整个网站（包括后来才渲染出来的内容、提示、约拍单文字）都换成对应语言。
// 做法：页面上的中文文字逐段对照下面的词典翻译，原文记下来，切回中文时还原。选择记在本机。
(function () {
  'use strict';
  var KEY = 'claire_lang';
  var ZH = /[㐀-鿿]/;

  // ---------- 词典：中文原文 → 英文 ----------
  var D = {
    // 导航 / 通用
    '首页': 'Home', '作品集': 'Portfolio', '服装道具': 'Wardrobe', '约拍单': 'Booking form', '我的拍摄订单': 'My bookings',
    '套餐': 'Packages', '工作台': 'Studio', '目录': 'Menu', '收起': 'Close', '导航': 'Directions', '取消': 'Cancel',
    '曦曦说': 'Xixi says', '神图有了！': 'Nailed it!', '曦曦说神图有了': 'Xixi Says: Nailed It!',
    '曦曦说神图有了 · 奥克兰陪拍': 'Xixi Says: Nailed It! · Auckland photo sessions',
    '全部': 'All', '无': 'None', '其他': 'Other', '待商量': 'To be discussed', '还没想好': 'Not sure yet',
    '已复制': 'Copied', '复制地址': 'Copy address', '用哪个地图打开': 'Open in which map?', 'Apple 地图': 'Apple Maps', 'Google 地图': 'Google Maps',
    '中文': '中文', '切换到中文': '切换到中文',
    '假发': 'Wigs', '头饰': 'Headwear', '配饰': 'Accessories', '其他配饰': 'Other accessories', '鞋袜': 'Shoes & socks', '手持道具': 'Hand props', '布景': 'Set dressing',
    '服装道具整理 prompt': 'Wardrobe sorting prompt', '复制 prompt': 'Copy prompt', '已复制 prompt': 'Prompt copied',
    '把截图连同这段话发给 AI，它会返回 JSON；JSON 和能用的商品图一起发给我，我放进网页。': 'Send your screenshots to an AI with this text. It returns JSON — send me the JSON and the usable product photos to add to the site.',
    '下一张': 'Next photo', '上一张': 'Previous photo', '清除': 'Clear', '按适合拍筛选': 'Filter by shoot type', '按标签筛选': 'Filter by tag', '全部摄影师': 'All photographers', '昱婷 妆': 'Makeup by Yuting', '看昱婷的妆面 ›': 'See Yuting\'s makeup ›', 'Cos 妆面': 'Cosplay makeup', '妆面': 'Makeup', 'Cos 妆': 'Cos makeup', '妆面记录': 'Makeup diary', '园丁': 'Gardener', '勘探员': 'Prospector', '宝石之国': 'Land of the Lustrous', '帕帕拉恰': 'Padparadscha', '夏以昼': 'Caleb', '红楼梦': 'Dream of the Red Chamber', '林黛玉': 'Lin Daiyu', '进击的巨人': 'Attack on Titan', '阿尔敏': 'Armin', '校园': 'Campus', '汉服夜景': 'Hanfu at night', '汉服 · 室内': 'Hanfu · Indoor', '汉服 · 室外': 'Hanfu · Outdoor', '古风 Cos': 'Traditional-style cosplay', '魏无羡': 'Wei Wuxian', '魔道祖师': 'Grandmaster of Demonic Cultivation', '楼梯': 'Stairs', '古风': 'Traditional', '夜景': 'Night', '多人': 'Group', '毕业照': 'Graduation', '生命力': 'Full of life', '曦曦': 'Xixi', '曦曦 摄': 'Shot by Xixi', '西兰花 摄': 'Shot by Broccoli', '看曦曦拍的 ›': 'See Xixi\'s shots ›', '看西兰花拍的 ›': 'See Broccoli\'s shots ›', '沈星回': 'Xavier', '萌宠': 'Pets', '双人': 'Duo', '标签': 'Tags', '恋与深空': 'Love and Deepspace', '祁煜': 'Rafayel', '使徒安': 'Ann (Disciple)', '第五人格': 'Identity V', '角色': 'Character', '日常': 'Everyday', '咖啡馆': 'Café', '女友视角': 'Girlfriend POV', '日常感 Cos': 'Everyday-vibe cosplay', '民宿': 'Guesthouse', '委托陪拍': 'Commissioned shoot', 'Cos委托': 'Cosplay commission', 'Cos委托 · 宜家': 'Cosplay commission · IKEA', '宜家': 'IKEA', '室外': 'Outdoor', '全职高手': 'The King\'s Avatar', '伞修橙': 'Sanxiucheng (trio)', '没有符合的道具': 'Nothing matches these filters', '样片': 'Sample shots', '情侣闺蜜': 'Couples & besties', '全部服装': 'All outfits', '全部道具': 'All props', '裙装': 'Skirts', '头纱': 'Veils',
    '灯光道具': 'Light props', '氛围道具': 'Mood props', '生日道具': 'Birthday props', '上衣': 'Tops', '套装': 'Sets', '手持道具': 'Hand props', '＋ 加入购物车': '+ Add to cart', '✓ 已加入': '✓ Added', '购物车': 'Cart', '已选道具': 'Selected props', '购物车是空的': 'Your cart is empty',
    '移除': 'Remove', '去约拍单 →': 'Go to booking form →', '清空': 'Clear', '道具免费使用，选好后在约拍单里一起发给我们': 'Props are free to use — send your picks with the booking form', '查看详情': 'Details', '关闭': 'Close', '颜色': 'Colour', '尺寸': 'Size', '适合拍': 'Great for',
    '出片': 'Our shots', '还没有出片': 'No shots with it yet', '商品原名': 'Original listing name', '拖尾后托': 'Train overskirt', '白色': 'White',
    '前 40cm / 后 90cm': 'Front 40cm / back 90cm', '情侣': 'Couples', '闺蜜': 'Besties', '生日': 'Birthday', '毕业': 'Graduation', 'CP向': 'CP', 'Cos正片': 'Cosplay shoot', 'Cos随拍': 'Casual cosplay', '正片': 'Full shoot',

    // 首页
    '把喜欢的角色，': 'Your favourite character,', '拍成神图': 'in a legendary shot', '把喜欢的角色，拍成神图': 'Your favourite character, in a legendary shot',
    'Cos陪拍': 'Cosplay shoots', 'CP正片': 'CP shoots', '团片': 'Group shoots', '日常写真': 'Everyday portraits', '奥克兰': 'Auckland',
    '看套餐': 'See packages', '约拍': 'Book a shoot', '拍什么': 'What we shoot', '二次元 Cos': 'Cosplay', '二次元': 'Cosplay', '三次元': 'Real life',
    '三次元写真': 'Real-life portraits', '漫展': 'Conventions', '在哪拍': 'Where we shoot', '手绘': 'Drawn', '真实': 'Map', '地图样式': 'Map style',
    '看作品集': 'See portfolio', '看全部套餐': 'See all packages', '去挑': 'Browse', '约拍免费任选，随便挑': 'Free to use on any shoot — pick anything you like',
    '关于我们': 'About us', '00年': 'Born 2000', '奥大PhD在读': 'PhD student at UoA', '照片': 'Photos', '视频': 'Video',
    '两个人的设备我们都会用，想用哪台都可以': 'We both know each other’s gear well — pick whichever camera you like',
    '想一起拍一组照片吗？': 'Want to shoot something together?',
    '点这里约时间，地点、角色、想要的感觉都可以慢慢聊': 'Pick a time here — we can chat about the location, character and vibe later',
    '去约拍 →': 'Book a shoot →', '起': 'from', '奥克兰手绘地图': 'Hand-drawn map of Auckland',
    '小米15 Pro 徕卡影像': 'Xiaomi 15 Pro (Leica)', '陆汐曦': 'Xixi Lu', '西兰花': 'Broccoli',

    // 地点 / 相册
    '樱花': 'Cherry blossoms', '温室': 'Greenhouse', '温室花园': 'Wintergardens', '城市': 'City', '城市公园': 'City park', '海边': 'Seaside',
    '火山口': 'Crater', '日落': 'Sunset', '公园': 'Park', '室内写真': 'Indoor portraits', '圣诞写真': 'Christmas portraits', '圣诞': 'Christmas', '咖啡厅': 'Café', '室内': 'Indoor', '写真': 'Portraits',
    '室内场景': 'Indoor scenes', '暂时还没有公开相册。': 'No public albums yet.', '把这个相册加入拍摄咨询': 'Add this album to my enquiry',
    '已加入参考相册': 'Added as a reference album', '示例': 'Sample',

    // 服装道具
    '实物': 'Item', '效果': 'Styled', '汉服': 'Hanfu', '日常服装': 'Everyday wear', '整理中': 'Coming soon', 'JK 制服': 'JK uniform', 'Lolita 裙': 'Lolita dress', '油纸伞': 'Paper umbrella',
    '猫耳发箍': 'Cat-ear headband', '花束': 'Bouquet', '道具': 'Props', '服装': 'Outfits', '饰品': 'Accessories', '全部饰品': 'All accessories', '＋ 加入拍摄意向': '+ Add to my shoot', '✓ 已加入意向': '✓ Added',
    '暂未选择': 'None selected yet',

    // 约拍单
    '拍摄类型': 'Shoot type', '其他拍摄类型': 'Other shoot type', '想拍什么': 'What would you like to shoot?',
    'Cos': 'Cosplay', 'CP向 Cos / 双人': 'CP cosplay / duo', 'Cos团片': 'Cosplay group', '委托跟拍': 'Commissioned follow-along',
    'JK / Lolita / 汉服': 'JK / Lolita / Hanfu', '生日 / 毕业': 'Birthday / graduation', '情侣 / 闺蜜': 'Couples / besties',
    '喜欢的风格': 'Preferred style', '清新自然': 'Fresh & natural', '氛围感': 'Atmospheric', '电影感': 'Cinematic', '明亮活泼': 'Bright & lively',
    '暗调情绪': 'Dark & moody', '梦幻唯美': 'Dreamy', '故事感': 'Story-driven', '其他风格': 'Other style', '想要什么风格': 'What style would you like?',
    '拍摄人数': 'Number of people', '日期和时间': 'Date & time', '上午': 'Morning', '下午': 'Afternoon', '傍晚 / 日落': 'Evening / sunset',
    '两位摄影师的设备都可以用，想用哪台说一声': "Both photographers' cameras are available, just tell us which one you'd like",
    '妆造': 'Makeup & styling', '不需要': 'Not needed', '造型': 'Styling', '化妆 / 造型': 'Makeup / styling', '化妆 + 造型': 'Makeup + styling', '接送': 'Pick-up', '需要接送': 'Need a ride',
    '需要': 'Yes', '上车地点': 'Pick-up spot', '价格整理中': 'Price coming soon', '接送 + 现场后勤': 'Ride + on-site help', '现场后勤': 'On-site help', '妆造和接送': 'Makeup, styling & rides',
    '不拍照，只约化妆 / 造型': 'No shoot, makeup / styling only', '全女团队': 'All-women team', '摄影': 'Photography', '摄影 · 造型': 'Photography · Styling',
    '化妆': 'Makeup', '接送 · 后勤': 'Rides · Logistics', '昱婷': 'Yuting', '天筱': 'Tianxiao',
    '拍摄地点': 'Location', '户外': 'Outdoor', '生成约拍单': 'Create booking form', '你的约拍单': 'Your booking form', '复制咨询内容': 'Copy text',
    '咨询文字已复制': 'Copied to clipboard', '天气': 'Weather', '请选择拍摄日期': 'Pick a shoot date', '正在查询天气…': 'Checking the weather…',
    '所选日期超出天气预报范围，暂时无法查询。': 'That date is beyond the forecast range for now.',
    '天气服务暂时不可用，请稍后重试。': 'The weather service is unavailable right now. Please try again later.',
    '天气仅供参考，预报可能变化。': 'Forecasts can change — for reference only.',
    // 天气总结
    '晴空万里': 'Clear skies', '晴间多云': 'Partly cloudy', '多云': 'Cloudy', '有雾': 'Foggy', '天气不错': 'Nice weather', '可能有雨': 'Chance of rain',
    '下雨': 'Rain', '雷阵雨': 'Thunderstorms', '下雪': 'Snow', '大风': 'Very windy', '有风': 'Breezy', '很热': 'Hot', '偏冷': 'Chilly',
    '很适合外景': 'Great for an outdoor shoot', '外景可以拍，记得带伞': 'Outdoor is fine — bring an umbrella',
    '外景可以拍，头发和裙摆容易被吹乱': 'Outdoor is fine — hair and skirts may get blown around',
    '外景可以拍，避开正午': 'Outdoor is fine — avoid midday', '外景可以拍，记得多穿一点': 'Outdoor is fine — dress warmly',
    '外景可能要改期，或换成室内': 'Outdoor may need to be rescheduled or moved indoors',
    // 约拍单生成的文字
    '你好！我想咨询一次陪拍预约 📷': 'Hi! I’d like to enquire about a photo session 📷', '请问这个时间方便吗？': 'Does this time work for you?',
    '希望日期': 'Preferred date', '希望时间': 'Preferred time', '拍摄环境': 'Setting', '参考相册': 'Reference album',

    // 套餐
    '陪拍套餐': 'Packages', '单人陪拍': 'Solo', '双人陪拍': 'Duo', '室内轻拍': 'Indoor mini', '室内日常': 'Indoor everyday', '体验': 'Taster', '单机位': 'One camera',
    '双机位': 'Two cameras', '自然陪拍': 'Natural', '剧情创作': 'Story-driven', '互动跟拍': 'Interactive', 'CP正片 ': 'CP shoot', '多人合照': 'Group photos',
    '剧情团片': 'Story group shoot', '单人': 'Solo', '双人': 'Duo', '团片 ': 'Group', '约这个': 'Book this', '主题写真': 'Themed portraits',
    '仅室内轻拍支持 1 小时预约': 'Only the indoor mini package can be booked for 1 hour',
    '生日随拍、咖啡厅、室内日常、简单氛围写真': 'Birthday snaps, cafés, indoor everyday moments, simple mood portraits',
    '户外写真、单人Cos正片、毕业照、个人主题拍摄': 'Outdoor portraits, solo cosplay shoots, graduation photos, personal themed shoots',
    '剧情向Cos正片、角色PV、氛围感主题创作、个人写真企划': 'Story-driven cosplay, character PVs, atmospheric themed work, personal portrait projects',
    '委托跟拍、情侣日常、闺蜜出游、双人互动随拍': 'Commissioned follow-along, couple days out, trips with besties, candid duo shots',
    'CP向Cos正片、双人剧情拍摄、情侣主题写真、双人创作企划': 'CP cosplay shoots, duo story shoots, couple themed portraits, duo creative projects',
    '多人Cos团片、角色合照、好友主题拍摄、团体互动': 'Cosplay group shoots, character group photos, themed shoots with friends, group interaction',
    '剧情向Cos团片、多人角色互动、主题企划、团体PV创作': 'Story-driven group cosplay, multi-character scenes, themed projects, group PVs',
    '拍摄服务': 'What’s included', '一位摄影师。自然抓拍、动作引导、主题构图，适合日常记录和常规 Cos 正片。':
      'One photographer. Candid shots, posing guidance and themed composition — great for everyday moments and standard cosplay shoots.',
    '两位合作多次的固定搭档，默契分工不抢机位，审美同频。同一个瞬间留下多个角度，也可以一人拍照一人拍视频，适合剧情向 Cos、CP 正片、主题企划。': 'Two photographers who have shot together many times: in sync, never in each other\'s way, with the same eye. One moment from several angles, or one on photos and one on video. Great for story-driven Cos, CP shoots and themed projects.',
    '两位摄影师。多角度同时拍，或一人拍照一人拍视频，适合剧情向 Cos、CP 正片、主题企划。':
      'Two photographers. Multiple angles at once, or one on photos and one on video — great for story-driven cosplay, CP shoots and themed projects.',
    '拍摄方向': 'Shoot direction', '可提前发参考图，讨论动作、场景、构图和氛围': 'Send reference pictures ahead to plan poses, scenes, composition and mood',
    '底片和后期': 'Photos & editing', '有效底片全送': 'All usable photos included', '底片全送': 'All photos included', '日常写真送两张后期，手机后期': 'Everyday portraits include 2 edited photos (edited on phone)', '支持基础调色，可沟通喜欢的色调': 'Basic colour grading — tell us the tones you like',
    'Cos 支持自行修图，也可以沟通后期需求': 'For cosplay you can retouch yourself, or ask us about editing',
    '日常写真可包含精修，具体数量预约时确认': 'Everyday portraits can include retouched photos — the number is confirmed when booking',
    '拍摄范围': 'Coverage area', '主要接 Auckland CBD / 中区及公共交通方便到达的区域，较远地区可提前沟通交通费用。':
      'Mainly Auckland CBD / central areas and places easy to reach by public transport. Further away? Let’s talk about travel costs first.',
    '预约须知': 'Booking notes', '确认日期、时间和套餐后，付总价 30% 定金即预约成功，定金抵扣尾款。':
      'Once the date, time and package are set, a 30% deposit confirms your booking. The deposit goes towards the final price.',
    '定金 30%': 'Deposit 30%',
    '改期和取消': 'Rescheduling & cancellation', '有事可提前沟通改期': 'Something came up? Let us know early and we’ll reschedule',
    '天气等不可控因素影响拍摄，可协商改期': 'If weather or other things outside our control affect the shoot, we can reschedule',
    '提前不足 24 小时取消或无故爽约，定金不退': 'Cancelling with less than 24 hours’ notice or not showing up forfeits the deposit',
    '场地费、门票等入场费用由客人承担': 'Venue fees, tickets and other entry costs are covered by the client',
    '团片以合照和互动为主，个人镜头视现场安排': 'Group shoots focus on group and interaction shots; solo shots depend on time on the day',
    '双机位的照片 / 视频形式和交付内容提前确认': 'For two-camera shoots, the photo / video format and deliverables are agreed in advance',
    '欢迎带图来问档期': 'Send us a picture and ask about availability', '照片 + 视频': 'Photos + video', '价格须知': 'Pricing',

    // 我的拍摄订单
    '密钥': 'Booking key', '查看': 'View', '请输入密钥': 'Please enter your booking key', '这台设备提交过': 'Submitted on this device',
    '联系方式': 'Contact', '微信号 / 小红书号 / 手机': 'WeChat / RED ID / phone', '提交约拍单': 'Submit booking', '请留下联系方式': 'Please leave a contact',
    '约拍单已提交': 'Booking submitted', '记好密钥，用它在「我的拍摄订单」看回复': 'Keep this key — use it in My bookings to see replies',
    '复制密钥': 'Copy key', '查看订单': 'View booking', '密钥已复制': 'Key copied', '待回复': 'Awaiting reply', '沟通中': 'In discussion',
    '待你确认': 'Waiting for you', '已完成': 'Completed', '已取消': 'Cancelled', '拍摄方案': 'Shoot plan', '拍摄信息': 'Shoot info',
    '留言': 'Messages', '还没有留言': 'No messages yet', '想补充或修改什么': 'Anything to add or change?', '发送留言': 'Send',
    '留言已发送': 'Message sent', '确认方案': 'Confirm plan', '确认这个拍摄方案吗？': 'Confirm this shoot plan?', '加到日历': 'Add to calendar',
    '取消这张订单': 'Cancel this booking', '订单已取消': 'Booking cancelled', '确定取消吗？可以写一下原因（可不填）': 'Cancel this booking? You can add a reason (optional)',
    '方案已经发给你了，看看没问题就确认': 'The plan is ready — confirm if it looks good', '修改约拍单': 'Edit booking', '保存修改': 'Save changes',
    '已保存修改': 'Changes saved', '不改了': 'Never mind', '正在修改': 'Editing', '我': 'Me',
    '喜欢的风格': 'Preferred style', '希望日期': 'Preferred date', '希望时间': 'Preferred time', '拍摄地点': 'Location', '套餐': 'Package',
    '拍摄类型': 'Shoot type', '服装道具': 'Wardrobe', '（修改了约拍单）': '(edited the booking)', '已确认': 'Confirmed',
    '提交太频繁了，过几分钟再试': 'Too many submissions — try again in a few minutes', '没有找到这个密钥对应的订单': 'No booking found for this key',
    '密钥格式不对': 'That key doesn’t look right', '方案已经发出，想改请留言': 'The plan has been sent — leave a message to change it',
    '拍摄暗号': 'Booking code', '查看拍摄': 'View booking', '请输入拍摄暗号': 'Please enter your booking code', '请重新输入暗号': 'Please re-enter the code',
    '已确认': 'Confirmed', '待确认 / 讨论中': 'Pending / in discussion', '日期与时间': 'Date & time', '地点': 'Location', '集合地址': 'Meeting point',
    '人数': 'People', '价格 / 定金': 'Price / deposit', '拍摄备注': 'Notes', '补充 / 修改建议': 'Comments / change requests', '暂无建议': 'No comments yet',
    '请填写内容': 'Please write something', '已提交补充建议': 'Comment sent', '确认当前版本的拍摄安排吗？': 'Confirm this version of the shoot plan?',
    '拍摄计划已确认': 'Shoot plan confirmed', '演示留言': 'Demo comment', '演示留言已显示（不会保存）': 'Demo comment shown (not saved)',
    '演示确认成功（不会保存）': 'Demo confirmation shown (not saved)', '月光主题 Cosplay（演示）': 'Moonlight cosplay (demo)', '仅供演示': 'Demo only',
    '服装自备 · 请提前15分钟集合': 'Bring your own outfit · please arrive 15 minutes early', '请求失败': 'Request failed',
    '尚未配置 Supabase': 'Supabase is not set up yet', '未配置 Supabase': 'Supabase not set up', '请先配置 Supabase': 'Please set up Supabase first', '请配置 Supabase': 'Please set up Supabase',
    '类型': 'Type', '地址': 'Address', '拍摄说明': 'Notes', '费用备注': 'Payment notes',

    // 工作台（我的版本）
    '多设备预览': 'Device preview', 'Supabase 连接': 'Supabase connection', '管理员邮箱': 'Admin email', '邮箱': 'Email', '相机': 'Cameras', '想用的相机': 'Preferred camera', '都可以': 'Any', '富士 X-T30': 'Fujifilm X-T30', '松下 G100': 'Panasonic G100', '手机': 'Phone', '胶片色调': 'Film-like colour', '直出好看': 'Great straight out of camera', '长焦拍站姐视角': 'Telephoto for fansite-style shots', '照片 + 视频': 'Photo + video', '小米15 Pro 徕卡 / iPhone': 'Xiaomi 15 Pro (Leica) / iPhone', '当场就能发': 'Ready to post right away', '化妆几位': 'Makeup for', '造型几位': 'Styling for', '初步意向就好，细节加微信再定': 'Just a rough idea for now. We will sort out the details on WeChat.', '只约化妆 / 造型': 'Makeup / styling only', '定金（30%）': 'Deposit (30%)', '尾款': 'Balance', '📅 点这里选日期': '📅 Tap to pick a date', '日期': 'Date', '预估费用': 'Estimated cost', '套餐还没选': 'No package picked yet', '加微信细聊': 'Chat with us on WeChat', '几个人拍': 'How many people', '几位摄影师': 'How many photographers', '是这个套餐吗？': 'Is this the package?', '1 人': '1 person', '2 人': '2 people', '3 人': '3 people', '4 人': '4 people', '1 位（单机位）': '1 (one camera)', '2 位（双机位）': '2 (two cameras)', '微信名：纸苹果': 'WeChat name: 纸苹果', '复制微信号': 'Copy WeChat ID', '微信号已复制': 'WeChat ID copied', '建议填写，收回执和回复提醒': 'Recommended: get a receipt and reply alerts', '已回复，邮件已发给客人': 'Replied and emailed', '密码': 'Password', '登录管理后台': 'Log in',
    '退出登录': 'Log out', '登录成功': 'Logged in', '创建 / 编辑拍摄事件': 'Create / edit a shoot', '拍摄标题': 'Shoot title', '开始时间': 'Start time',
    '结束时间': 'End time', '详细地址': 'Full address', '价格 / 定金备注': 'Price / deposit notes', '服装、道具、拍摄备注': 'Outfits, props and notes',
    '拍摄暗号（可自定义）': 'Booking code (customisable)', '自动推荐': 'Suggest one', '保存拍摄事件': 'Save shoot', '清空表单': 'Clear form',
    '拍摄事件列表': 'Shoots', '还没有拍摄事件。': 'No shoots yet.', '事件已保存，请妥善分享拍摄暗号': 'Saved — share the booking code carefully',
    '保存失败': 'Save failed', '已取消': 'Cancelled', '已选择暗号': 'Code selected', '确定取消该事件？': 'Cancel this shoot?', '确认该事件？': 'Confirm this shoot?',
    '结束时间必须晚于开始时间': 'The end time must be after the start time', '暗号请使用6–48位英文字母、数字或连字符': 'Codes must be 6–48 letters, numbers or hyphens',
    '已切换中文': '已切换中文'
  };

  // ---------- 带数字的固定句式 ----------
  var hrs = function (n) { return n + (n === '1' ? ' hr' : ' hrs'); };
  var P = [
    [/^回执已发到 (.+)，没收到看看垃圾箱$/, function (m) { return 'Receipt sent to ' + m[1] + '. Not there? Check spam.'; }],
    [/^\$(\d+) 起$/, function (m) { return 'from $' + m[1]; }],
    [/^化妆 × (\d+)$/, function (m) { return 'Makeup × ' + m[1]; }],
    [/^造型 × (\d+)$/, function (m) { return 'Styling × ' + m[1]; }],
    [/^现场后勤 × (\d+)h$/, function (m) { return 'On-site help × ' + m[1] + 'h'; }],
    [/^接送（起）$/, function () { return 'Ride (from)'; }],
    [/^样片 (\d+)$/, function (m) { return 'Samples ' + m[1]; }],
    [/^(\d+) 件$/, function (m) { return m[1] + (m[1] === '1' ? ' item' : ' items'); }],
    [/^第 (\d+) 张$/, function (m) { return 'Photo ' + m[1]; }],
    [/^(\d+) 张$/, function (m) { return m[1] + (m[1] === '1' ? ' photo' : ' photos'); }],
    [/^人均 \$(.+)\/小时$/, function (m) { return '≈ $' + m[1] + '/hr per person'; }],
    [/^\/ (\d+)小时$/, function (m) { return '/ ' + hrs(m[1]); }],
    [/^(\d+)小时$/, function (m) { return hrs(m[1]); }],
    [/^(\d+)位摄影师$/, function (m) { return m[1] + (m[1] === '1' ? ' photographer' : ' photographers'); }],
    [/^(\d+)人$/, function (m) { return m[1] + (m[1] === '1' ? ' person' : ' people'); }],
    [/^(\d+)–(\d+)人$/, function (m) { return m[1] + '–' + m[2] + ' people'; }],
    [/^定金 NZ\$(\d+)$/, function (m) { return 'Deposit NZ$' + m[1]; }],
    [/^☂ 降雨概率 (\d+)%$/, function (m) { return '☂ Chance of rain ' + m[1] + '%'; }],
    [/^🍃 最大风速 (.+) km\/h$/, function (m) { return '🍃 Max wind ' + m[1] + ' km/h'; }]
  ];

  function phrase(s) {
    var t = s.trim();
    if (!t || !ZH.test(t)) return s;
    if (Object.prototype.hasOwnProperty.call(D, t)) return pad(s, D[t]);
    for (var i = 0; i < P.length; i++) { var m = P[i][0].exec(t); if (m) return pad(s, P[i][1](m)); }
    // 多行文字（约拍单、订单说明）：逐行翻译「标签：内容」
    if (t.indexOf('\n') >= 0) return t.split('\n').map(line).join('\n');
    var seps = [' · ', '、', '，', ' / ', ' '];
    for (var k = 0; k < seps.length; k++) {
      if (t.indexOf(seps[k]) > 0) {
        var parts = t.split(seps[k]), out = parts.map(phrase);
        if (out.join('') !== parts.join('') || !out.some(function (x) { return ZH.test(x); })) {
          return pad(s, out.join(seps[k] === '、' || seps[k] === '，' ? ', ' : seps[k]));
        }
      }
    }
    // 中文 + 价格，如「单机位 NZ$80」「室内轻拍 · $40/1h」
    var mm = /^(.*?[㐀-鿿])\s*((?:NZ)?\$.*)$/.exec(t);
    if (mm) return pad(s, phrase(mm[1]) + ' ' + mm[2]);
    if (missing.indexOf(t) < 0) missing.push(t);
    return s;
  }
  function line(l) {
    var m = /^([^：]+)：(.*)$/.exec(l);
    if (!m) return phrase(l);
    var LBL = { '套餐': 'Package', '服装道具': 'Outfits & props' };
    return (LBL[m[1].trim()] || phrase(m[1])) + ': ' + m[2].split('、').map(phrase).join(', ');
  }
  function pad(orig, t) {
    var lead = /^\s*/.exec(orig)[0], tail = /\s*$/.exec(orig)[0];
    return lead + t + tail;
  }
  var missing = [];

  // ---------- 应用到页面 ----------
  var lang = 'zh';
  try { lang = localStorage.getItem(KEY) === 'en' ? 'en' : 'zh'; } catch (e) {}
  var texts = [];          // [节点, 原文]
  var attrs = [];          // [元素, 属性, 原文]
  var ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];
  var busy = false;

  function doText(n) {
    var v = n.nodeValue;
    if (!v || !ZH.test(v)) return;
    var p = n.parentElement;
    if (!p || p.closest('script,style,[data-no-i18n]')) return;
    var t = phrase(v);
    if (t !== v) { texts.push([n, v]); n.nodeValue = t; }
  }
  function doAttrs(el) {
    ATTRS.forEach(function (a) {
      var v = el.getAttribute && el.getAttribute(a);
      if (v && ZH.test(v)) { var t = phrase(v); if (t !== v) { attrs.push([el, a, v]); el.setAttribute(a, t); } }
    });
  }
  // 首页大标题：中文按单个字拆、英文按单词拆（开场动画逐个蹦出），换语言时重新生成
  var HERO_EN = ['Your favourite character,', 'in a legendary shot'];
  var heroEl = document.querySelector('#home .hero h1');
  var HERO_ZH = heroEl ? heroEl.innerHTML.split(/<br\s*\/?>/i).map(function (x) { return x.replace(/<[^>]+>/g, '').trim(); }) : [];
  if (heroEl) heroEl.setAttribute('data-no-i18n', '');
  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function splitHero(el, split) {
    el = el || heroEl; if (!el) return;
    var lines = lang === 'en' ? HERO_EN : HERO_ZH;
    var doSplit = split || el.dataset.split === '1';
    el.setAttribute('aria-label', lines.join(lang === 'en' ? ' ' : ''));
    el.innerHTML = lines.map(function (l) {
      if (!doSplit) return esc(l);
      if (lang === 'en') return l.split(/(\s+)/).map(function (w) { return /^\s+$/.test(w) ? ' ' : '<span class="ch" aria-hidden="true">' + esc(w) + '</span>'; }).join('');
      return Array.from(l).map(function (c) { return '<span class="ch" aria-hidden="true">' + esc(c) + '</span>'; }).join('');
    }).join('<br>');
    if (doSplit) el.dataset.split = '1';
  }
  function walk(root) {
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1) return;
    doAttrs(root);
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    var n;
    while ((n = w.nextNode())) {
      if (n.nodeType === 3) doText(n);
      else doAttrs(n);
    }
  }
  function apply() {
    busy = true;
    splitHero();
    walk(document.body);
    if (ZH.test(document.title)) { attrs.push([document, 'title', document.title]); document.title = phrase(document.title); }
    busy = false;
  }
  function restore() {
    busy = true;
    texts.forEach(function (x) { if (x[0].isConnected) x[0].nodeValue = x[1]; });
    attrs.forEach(function (x) { if (x[0] === document) document.title = x[2]; else if (x[0].isConnected) x[0].setAttribute(x[1], x[2]); });
    texts = []; attrs = [];
    splitHero();
    busy = false;
  }
  var ob = new MutationObserver(function (list) {
    if (busy || lang !== 'en') return;
    busy = true;
    list.forEach(function (m) {
      if (m.type === 'characterData') doText(m.target);
      else if (m.type === 'attributes') doAttrs(m.target);
      else m.addedNodes.forEach(walk);
    });
    busy = false;
  });
  ob.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });

  // 弹窗里的确认文字也翻译
  var nativeConfirm = window.confirm.bind(window);
  window.confirm = function (msg) { return nativeConfirm(lang === 'en' ? phrase(String(msg)) : msg); };

  function setButton() {
    var b = document.getElementById('langBtn');
    if (b) { b.textContent = lang === 'en' ? '中文' : 'EN'; b.setAttribute('aria-label', lang === 'en' ? '切换到中文' : 'Switch to English'); }
  }
  function set(next) {
    lang = next === 'en' ? 'en' : 'zh';
    try { localStorage.setItem(KEY, lang); } catch (e) {}
    document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
    if (lang === 'en') apply(); else restore();
    setButton();
  }
  window.ClaireI18n = {
    get lang() { return lang; },
    set: set,
    toggle: function () { set(lang === 'en' ? 'zh' : 'en'); },
    t: function (s) { return lang === 'en' ? phrase(String(s)) : s; },
    missing: missing,
    add: function (o) { Object.keys(o || {}).forEach(function (k) { if (k && o[k]) D[k] = o[k]; }); if (lang === 'en') { busy = true; walk(document.body); busy = false; } },
    splitHero: splitHero
  };
  if (lang === 'en') { document.documentElement.lang = 'en'; apply(); }
  setButton();
})();
