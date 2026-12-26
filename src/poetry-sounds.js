// 字音提示按字列出，连读时的变调由朗读者处理。与卷号对齐，不含标点。
const tones=[
 'chuáng qián míng yuè guāng yí shì dì shàng shuāng jǔ tóu wàng míng yuè dī tóu sī gù xiāng', // 0 床前明月
 'chūn mián bù jué xiǎo chù chù wén tí niǎo yè lái fēng yǔ shēng huā luò zhī duō shǎo', // 1 春眠不觉
 'bái rì yī shān jǐn huáng hé rù hǎi liú yù qióng qiān lǐ mù gèng shàng yī céng lóu', // 2 白日依山
 'qiān shān niǎo fēi jué wàn jìng rén zōng miè gū zhōu suō lì wēng dú diào hán jiāng xuě', // 3 千山鸟飞
 'kōng shān bù jiàn rén dàn wén rén yǔ xiǎng fǎn jǐng rù shēn lín fù zhào qīng tái shàng', // 4 空山不见
 'zhòng niǎo gāo fēi jǐn gū yún dú qù xián xiāng kàn liǎng bù yàn zhǐ yǒu jìng tíng shān', // 5 众鸟高飞
 'rì zhào xiāng lú shēng zǐ yān yáo kàn pù bù guà qián chuān fēi liú zhí xià sān qiān chǐ yí shì yín hé luò jiǔ tiān', // 6 日照香炉
 'zhāo cí bái dì cǎi yún jiān qiān lǐ jiāng líng yī rì huán liǎng àn yuán shēng tí bù zhù qīng zhōu yǐ guò wàn chóng shān', // 7 朝辞白帝
 'liǎng gè huáng lí míng cuì liǔ yī háng bái lù shàng qīng tiān chuāng hán xī lǐng qiān qiū xuě mén bó dōng wú wàn lǐ chuán', // 8 两个黄鹂
 'yuè luò wū tí shuāng mǎn tiān jiāng fēng yú huǒ duì chóu mián gū sū chéng wài hán shān sì yè bàn zhōng shēng dào kè chuán', // 9 月落乌啼
 'yuǎn shàng hán shān shí jìng xié bái yún shēng chù yǒu rén jiā tíng chē zuò ài fēng lín wǎn shuāng yè hóng yú èr yuè huā', // 10 远上寒山
 'rén xián guì huā luò yè jìng chūn shān kōng yuè chū jīng shān niǎo shí míng chūn jiàn zhōng', // 11 人闲桂花
 'míng yuè jǐ shí yǒu bǎ jiǔ wèn qīng tiān bù zhī tiān shàng gōng què jīn xī shì hé nián wǒ yù chéng fēng guī qù yòu kǒng qióng lóu yù yǔ gāo chù bù shèng hán qǐ wǔ nòng qīng yǐng hé sì zài rén jiān zhuǎn zhū gé dī qǐ hù zhào wú mián bù yīng yǒu hèn hé shì cháng xiàng bié shí yuán rén yǒu bēi huān lí hé yuè yǒu yīn qíng yuán quē cǐ shì gǔ nán quán dàn yuàn rén cháng jiǔ qiān lǐ gòng chán juān', // 12 明月几时
 'cháng jì xī tíng rì mù chén zuì bù zhī guī lù xìng jǐn wǎn huí zhōu wù rù ǒu huā shēn chù zhēng dù zhēng dù jīng qǐ yī tān ōu lù', // 13 常记溪亭
 'míng yuè bié zhī jīng què qīng fēng bàn yè míng chán dào huā xiāng lǐ shuō fēng nián tīng qǔ wā shēng yī piàn qī bā gè xīng tiān wài liǎng sān diǎn yǔ shān qián jiù shí máo diàn shè lín biān lù zhuǎn xī qiáo hū xiàn', // 14 明月别枝
 'yī qǔ xīn cí jiǔ yī bēi qù nián tiān qì jiù tíng tái xī yáng xī xià jǐ shí huí wú kě nài hé huā luò qù sì céng xiāng shí yàn guī lái xiǎo yuán xiāng jìng dú pái huái', // 15 一曲新词
 'bì yún tiān huáng yè dì qiū sè lián bō bō shàng hán yān cuì shān yìng xié yáng tiān jiē shuǐ fāng cǎo wú qíng gèng zài xié yáng wài àn xiāng hún zhuī lǚ sī yè yè chú fēi hǎo mèng liú rén shuì míng yuè lóu gāo xiū dú yǐ jiǔ rù chóu cháng huà zuò xiāng sī lèi', // 16 碧云天黄
 'dōng fēng yè fàng huā qiān shù gèng chuī luò xīng rú yǔ bǎo mǎ diāo chē xiāng mǎn lù fèng xiāo shēng dòng yù hú guāng zhuǎn yī yè yú lóng wǔ é ér xuě liǔ huáng jīn lǚ xiào yǔ yíng yíng àn xiāng qù zhòng lǐ xún tā qiān bǎi dù mò rán huí shǒu nà rén què zài dēng huǒ lán shān chù', // 17 东风夜放
 'zuó yè yǔ shū fēng zhòu nóng shuì bù xiāo cán jiǔ shì wèn juǎn lián rén què dào hǎi táng yī jiù zhī fǒu zhī fǒu yīng shì lǜ féi hóng shòu', // 18 昨夜雨疏
 'wǒ zhù cháng jiāng tóu jūn zhù cháng jiāng wěi rì rì sī jūn bù jiàn jūn gòng yǐn cháng jiāng shuǐ cǐ shuǐ jǐ shí xiū cǐ hèn hé shí yǐ zhǐ yuàn jūn xīn sì wǒ xīn dìng bù fù xiāng sī yì', // 19 我住长江
 'xiān yún nòng qiǎo fēi xīng chuán hèn yín hàn tiáo tiáo àn dù jīn fēng yù lù yī xiāng féng biàn shèng què rén jiān wú shù róu qíng sì shuǐ jiā qī rú mèng rěn gù què qiáo guī lù liǎng qíng ruò shì jiǔ cháng shí yòu qǐ zài zhāo zhāo mù mù', // 20 纤云弄巧
 'mò tīng chuān lín dǎ yè shēng hé fáng yín xiào qiě xú xíng zhú zhàng máng xié qīng shèng mǎ shéi pà yī suō yān yǔ rèn píng shēng liào qiào chūn fēng chuī jiǔ xǐng wēi lěng shān tóu xié zhào què xiāng yíng huí shǒu xiàng lái xiāo sè chù guī qù yě wú fēng yǔ yě wú qíng', // 21 莫听穿林
 'máo yán dī xiǎo xī shàng qīng qīng cǎo zuì lǐ wú yīn xiāng mèi hǎo bái fà shéi jiā wēng ǎo dà ér chú dòu xī dōng zhōng ér zhèng zhī jī lóng zuì xǐ xiǎo ér wú lài xī tóu wò bō lián péng', // 22 茅檐低小
 'yì wài duàn qiáo biān jì mò kāi wú zhǔ yǐ shì huáng hūn dú zì chóu gèng zhuó fēng hé yǔ wú yì kǔ zhēng chūn yī rèn qún fāng dù líng luò chéng ní niǎn zuò chén zhǐ yǒu xiāng rú gù', // 23 驿外断桥
 'gù rén xī cí huáng hè lóu yān huā sān yuè xià yáng zhōu gū fān yuǎn yǐng bì kōng jǐn wéi jiàn cháng jiāng tiān jì liú', // 24 故人西辞
 'tiān mén zhōng duàn chǔ jiāng kāi bì shuǐ dōng liú zhì cǐ huí liǎng àn qīng shān xiāng duì chū gū fān yī piàn rì biān lái', // 25 天门中断
 'jiāng nán kě cǎi lián lián yè hé tián tián yú xì lián yè jiān yú xì lián yè dōng yú xì lián yè xī yú xì lián yè nán yú xì lián yè běi', // 26 江南可采
 'chì lè chuān yīn shān xià tiān sì qióng lú lǒng gài sì yě tiān cāng cāng yě máng máng fēng chuī cǎo dī xiàn niú yáng', // 27 敕勒川阴
 'dān chē yù wèn biān shǔ guó guò jū yán zhēng péng chū hàn sài guī yàn rù hú tiān dà mò gū yān zhí cháng hé luò rì yuán xiāo guān féng hòu qí dū hù zài yān rán', // 28 单车欲问
 'dōng lín jié shí yǐ guān cāng hǎi shuǐ hé dàn dàn shān dǎo sǒng zhì shù mù cóng shēng bǎi cǎo fēng mào qiū fēng xiāo sè hóng bō yǒng qǐ rì yuè zhī xíng ruò chū qí zhōng xīng hàn càn làn ruò chū qí lǐ xìng shèn zhì zāi gē yǐ yǒng zhì', // 29 东临碣石
 'gū shān sì běi jiǎ tíng xī shuǐ miàn chū píng yún jiǎo dī jǐ chù zǎo yīng zhēng nuǎn shù shéi jiā xīn yàn zhuó chūn ní luàn huā jiàn yù mí rén yǎn qiǎn cǎo cái néng mò mǎ tí zuì ài hú dōng xíng bù zú lǜ yáng yīn lǐ bái shā dī', // 30 孤山寺北
 'dài zōng fú rú hé qí lǔ qīng wèi liǎo zào huà zhōng shén xiù yīn yáng gē hūn xiǎo dàng xiōng shēng céng yún jué zì rù guī niǎo huì dāng líng jué dǐng yī lǎn zhòng shān xiǎo', // 31 岱宗夫如
 'kū téng lǎo shù hūn yā xiǎo qiáo liú shuǐ rén jiā gǔ dào xī fēng shòu mǎ xī yáng xī xià duàn cháng rén zài tiān yá', // 32 枯藤老树
 'huáng hé yuǎn shàng bái yún jiān yī piàn gū chéng wàn rèn shān qiāng dí hé xū yuàn yáng liǔ chūn fēng bù dù yù mén guān', // 33 黄河远上
 'sài xià qiū lái fēng jǐng yì héng yáng yàn qù wú liú yì sì miàn biān shēng lián jiǎo qǐ qiān zhàng lǐ cháng yān luò rì gū chéng bì zhuó jiǔ yī bēi jiā wàn lǐ yān rán wèi lè guī wú jì qiāng guǎn yōu yōu shuāng mǎn dì rén bù mèi jiāng jūn bái fà zhēng fū lèi', // 34 塞下秋来
 'shuǐ guāng liàn yàn qíng fāng hǎo shān sè kōng méng yǔ yì qí yù bǎ xī hú bǐ xī zǐ dàn zhuāng nóng mǒ zǒng xiāng yí', // 35 水光潋滟
 'hǎo yǔ zhī shí jié dāng chūn nǎi fā shēng suí fēng qián rù yè rùn wù xì wú shēng yě jìng yún jù hēi jiāng chuán huǒ dú míng xiǎo kàn hóng shī chù huā zhòng jǐn guān chéng', // 36 好雨知时
 'wù sōng hàng dàng tiān yǔ yún yǔ shān yǔ shuǐ shàng xià yī bái hú shàng yǐng zi wéi cháng dī yī hén hú xīn tíng yī diǎn yǔ yú zhōu yī jiè zhōu zhōng rén liǎng sān lì ér yǐ', // 37 雾凇沆砀
 'piān ruò jīng hóng wǎn ruò yóu lóng róng yào qiū jú huá mào chūn sōng fǎng fú xī ruò qīng yún zhī bì yuè piāo yáo xī ruò liú fēng zhī huí xuě', // 38 翩若惊鸿
 'hú guāng qiū yuè liǎng xiāng hé tán miàn wú fēng jìng wèi mó yáo wàng dòng tíng shān shuǐ cuì bái yín pán lǐ yī qīng luó', // 39 湖光秋月
 'běi fēng juǎn dì bái cǎo zhé hú tiān bā yuè jí fēi xuě hū rú yī yè chūn fēng lái qiān shù wàn shù lí huā kāi', // 40 北风卷地
 'shān xià lán yá duǎn jìn xī sōng jiān shā lù jìng wú ní xiāo xiāo mù yǔ zǐ guī tí shéi dào rén shēng wú zài shào mén qián liú shuǐ shàng néng xī xiū jiāng bái fà chàng huáng jī', // 41 山下兰芽
 'é é é qū xiàng xiàng tiān gē bái máo fú lǜ shuǐ hóng zhǎng bō qīng bō', // 42 鹅鹅鹅曲
 'yuǎn kàn shān yǒu sè jìn tīng shuǐ wú shēng chūn qù huā hái zài rén lái niǎo bù jīng', // 43 远看山有
 'chú hé rì dāng wǔ hàn dī hé xià tǔ shéi zhī pán zhōng cān lì lì jiē xīn kǔ', // 44 锄禾日当
 'xiǎo shí bù shí yuè hū zuò bái yù pán yòu yí yáo tái jìng fēi zài qīng yún duān', // 45 小时不识
 'jiě luò sān qiū yè néng kāi èr yuè huā guò jiāng qiān chǐ làng rù zhú wàn gān xié', // 46 解落三秋
 'sōng xià wèn tóng zǐ yán shī cǎi yào qù zhǐ zài cǐ shān zhōng yún shēn bù zhī chù', // 47 松下问童
 'lǐ bái chéng zhōu jiāng yù xíng hū wén àn shàng tà gē shēng táo huā tán shuǐ shēn qiān chǐ bù jí wāng lún sòng wǒ qíng', // 48 李白乘舟
 'xiǎo wá chēng xiǎo tǐng tōu cǎi bái lián huí bù jiě cáng zōng jì fú píng yī dào kāi', // 49 小娃撑小
 'quán yǎn wú shēng xī xì liú shù yīn zhào shuǐ ài qíng róu xiǎo hé cái lù jiān jiān jiǎo zǎo yǒu qīng tíng lì shàng tóu', // 50 泉眼无声
 'tóu shàng hóng guān bù yòng cái mǎn shēn xuě bái zǒu jiāng lái píng shēng bù gǎn qīng yán yǔ yī jiào qiān mén wàn hù kāi', // 51 头上红冠
 'qiáng jiǎo shù zhī méi líng hán dú zì kāi yáo zhī bù shì xuě wèi yǒu àn xiāng lái', // 52 墙角数枝
 'péng tóu zhì zǐ xué chuí lún cè zuò méi tái cǎo yìng shēn lù rén jiè wèn yáo zhāo shǒu pà dé yú jīng bù yìng rén', // 53 蓬头稚子
 'wēi lóu gāo bǎi chǐ shǒu kě zhāi xīng chén bù gǎn gāo shēng yǔ kǒng jīng tiān shàng rén', // 54 危楼高百
 'bì yù zhuāng chéng yī shù gāo wàn tiáo chuí xià lǜ sī tāo bù zhī xì yè shéi cái chū èr yuè chūn fēng sì jiǎn dāo', // 55 碧玉妆成
 'cǎo zhǎng yīng fēi èr yuè tiān fú dī yáng liǔ zuì chūn yān ér tóng sàn xué guī lái zǎo máng chèn dōng fēng fàng zhǐ yuān', // 56 草长莺飞
 'lí lí yuán shàng cǎo yī suì yī kū róng yě huǒ shāo bù jǐn chūn fēng chuī yòu shēng', // 57 离离原上
 'bì jìng xī hú liù yuè zhōng fēng guāng bù yǔ sì shí tóng jiē tiān lián yè wú qióng bì yìng rì hé huā bié yàng hóng', // 58 毕竟西湖
 'chūn zhòng yī lì sù qiū shōu wàn kē zǐ sì hǎi wú xián tián nóng fū yóu è sǐ', // 59 春种一粒
 'jiāng shàng wǎng lái rén dàn ài lú yú měi jūn kàn yī yè zhōu chū mò fēng bō lǐ', // 60 江上往来
 'mù tóng qí huáng niú gē shēng zhèn lín yuè yì yù bǔ míng chán hū rán bì kǒu lì', // 61 牧童骑黄
 'xiāo xiāo wú yè sòng hán shēng jiāng shàng qiū fēng dòng kè qíng zhī yǒu ér tóng tiǎo cù zhī yè shēn lí luò yī dēng míng', // 62 萧萧梧叶
 'yuè hēi jiàn yú dēng gū guāng yī diǎn yíng wēi wēi fēng cù làng sàn zuò mǎn hé xīng', // 63 月黑见渔
 'hé yè luó qún yī sè cái fú róng xiàng liǎn liǎng biān kāi luàn rù chí zhōng kàn bù jiàn wén gē shǐ jué yǒu rén lái', // 64 荷叶罗裙
 'chí rì jiāng shān lì chūn fēng huā cǎo xiāng ní róng fēi yàn zǐ shā nuǎn shuì yuān yāng', // 65 迟日江山
 'zhú wài táo huā sān liǎng zhī chūn jiāng shuǐ nuǎn yā xiān zhī lóu hāo mǎn dì lú yá duǎn zhèng shì hé tún yù shàng shí', // 66 竹外桃花
 'méi zǐ huáng shí rì rì qíng xiǎo xī fàn jǐn què shān xíng lǜ yīn bù jiǎn lái shí lù tiān dé huáng lí sì wǔ shēng', // 67 梅子黄时
 'jiāng nán hǎo fēng jǐng jiù céng ān rì chū jiāng huā hóng shèng huǒ chūn lái jiāng shuǐ lǜ rú lán néng bù yì jiāng nán', // 68 江南好风
 'dú lián yōu cǎo jiàn biān shēng shàng yǒu huáng lí shēn shù míng chūn cháo dài yǔ wǎn lái jí yě dù wú rén zhōu zì héng', // 69 独怜幽草
 'bào zhú shēng zhōng yī suì chú chūn fēng sòng nuǎn rù tú sū qiān mén wàn hù tóng tóng rì zǒng bǎ xīn táo huàn jiù fú', // 70 爆竹声中
 'qīng míng shí jié yǔ fēn fēn lù shàng xíng rén yù duàn hún jiè wèn jiǔ jiā hé chù yǒu mù tóng yáo zhǐ xìng huā cūn', // 71 清明时节
 'dú zài yì xiāng wéi yì kè měi féng jiā jié bèi sī qīn yáo zhī xiōng dì dēng gāo chù biàn chā zhū yú shǎo yī rén', // 72 独在异乡
 'rén jiān sì yuè fāng fēi jǐn shān sì táo huā shǐ shèng kāi cháng hèn chūn guī wú mì chù bù zhī zhuǎn rù cǐ zhōng lái', // 73 人间四月
 'bā yuè tāo shēng hǒu dì lái tóu gāo shù zhàng chù shān huí xū yú què rù hǎi mén qù juǎn qǐ shā duī sì xuě duī', // 74 八月涛声
 'hé jǐn yǐ wú qíng yǔ gài jú cán yóu yǒu ào shuāng zhī yī nián hǎo jǐng jūn xū jì zuì shì chéng huáng jú lǜ shí', // 75 荷尽已无
 'yī dào cán yáng pū shuǐ zhōng bàn jiāng sè sè bàn jiāng hóng kě lián jiǔ yuè chū sān yè lù sì zhēn zhū yuè sì gōng', // 76 一道残阳
 'héng kàn chéng lǐng cè chéng fēng yuǎn jìn gāo dī gè bù tóng bù shí lú shān zhēn miàn mù zhǐ yuán shēn zài cǐ shān zhōng', // 77 横看成岭
 'méi xuě zhēng chūn wèi kěn xiáng sāo rén gē bǐ fèi píng zhāng méi xū xùn xuě sān fēn bái xuě què shū méi yī duàn xiāng', // 78 梅雪争春
 'yún mǔ píng fēng zhú yǐng shēn cháng hé jiàn luò xiǎo xīng chén cháng é yīng huǐ tōu líng yào bì hǎi qīng tiān yè yè xīn', // 79 云母屏风
 'pú táo měi jiǔ yè guāng bēi yù yǐn pí pá mǎ shàng cuī zuì wò shā chǎng jūn mò xiào gǔ lái zhēng zhàn jǐ rén huí', // 80 葡萄美酒
 'qín shí míng yuè hàn shí guān wàn lǐ cháng zhēng rén wèi huán dàn shǐ lóng chéng fēi jiàng zài bù jiào hú mǎ dù yīn shān', // 81 秦时明月
 'shēng dāng zuò rén jié sǐ yì wéi guǐ xióng zhì jīn sī xiàng yǔ bù kěn guò jiāng dōng', // 82 生当作人
 'qiān lǐ huáng yún bái rì xūn běi fēng chuī yàn xuě fēn fēn mò chóu qián lù wú zhī jǐ tiān xià shéi rén bù shí jūn', // 83 千里黄云
 'méi zǐ jīn huáng xìng zǐ féi mài huā xuě bái cài huā xī rì cháng lí luò wú rén guò wéi yǒu qīng tíng jiá dié fēi', // 84 梅子金黄
 'lí luò shū shū yī jìng shēn shù tóu xīn lǜ wèi chéng yīn ér tóng jí zǒu zhuī huáng dié fēi rù cài huā wú chù xún', // 85 篱落疏疏
 'huáng shī tǎ qián jiāng shuǐ dōng chūn guāng lǎn kùn yǐ wēi fēng táo huā yī cù kāi wú zhǔ kě ài shēn hóng ài qiǎn hóng', // 86 黄师塔前
 'bù lùn píng dì yǔ shān jiān wú xiàn fēng guāng jǐn bèi zhàn cǎi dé bǎi huā chéng mì hòu wèi shéi xīn kǔ wèi shéi tián', // 87 不论平地
 'hán yǔ lián jiāng yè rù wú píng míng sòng kè chǔ shān gū luò yáng qīn yǒu rú xiāng wèn yī piàn bīng xīn zài yù hú', // 88 寒雨连江
 'yuè hēi yàn fēi gāo chán yú yè dùn táo yù jiāng qīng qí zhú dà xuě mǎn gōng dāo', // 89 月黑雁飞
 'wǒ jiā xǐ yàn chí tóu shù duǒ duǒ huā kāi dàn mò hén bù yào rén kuā hǎo yán sè zhǐ liú qīng qì mǎn qián kūn', // 90 我家洗砚
 'qī xī jīn xiāo kàn bì xiāo qiān niú zhī nǚ dù hé qiáo jiā jiā qǐ qiǎo wàng qiū yuè chuān jǐn hóng sī jǐ wàn tiáo', // 91 七夕今宵
 'sǐ qù yuán zhī wàn shì kōng dàn bēi bù jiàn jiǔ zhōu tóng wáng shī běi dìng zhōng yuán rì jiā jì wú wàng gào nǎi wēng', // 92 死去元知
 'shān wài qīng shān lóu wài lóu xī hú gē wǔ jǐ shí xiū nuǎn fēng xūn dé yóu rén zuì zhí bǎ háng zhōu zuò biàn zhōu', // 93 山外青山
 'jiǔ zhōu shēng qì shì fēng léi wàn mǎ qí yīn jiū kě āi wǒ quàn tiān gōng chóng dǒu sǒu bù jū yī gé jiàng rén cái', // 94 九州生气
 'cí mǔ shǒu zhōng xiàn yóu zǐ shēn shàng yī lín xíng mì mì féng yì kǒng chí chí guī shéi yán cùn cǎo xīn bào dé sān chūn huī', // 95 慈母手中
 'kōng shān xīn yǔ hòu tiān qì wǎn lái qiū míng yuè sōng jiān zhào qīng quán shí shàng liú zhú xuān guī huàn nǚ lián dòng xià yú zhōu suí yì chūn fāng xiē wáng sūn zì kě liú', // 96 空山新雨
 'tiān jiē xiǎo yǔ rùn rú sū cǎo sè yáo kàn jìn què wú zuì shì yī nián chūn hǎo chù jué shèng yān liǔ mǎn huáng dū', // 97 天街小雨
 'xī sài shān qián bái lù fēi táo huā liú shuǐ guì yú féi qīng ruò lì lǜ suō yī xié fēng xì yǔ bù xū guī', // 98 西塞山前
 'bàn mǔ fāng táng yī jiàn kāi tiān guāng yún yǐng gòng pái huái wèn qú nǎ dé qīng rú xǔ wèi yǒu yuán tóu huó shuǐ lái', // 99 半亩方塘
 'zhòu chū yún tián yè jī má cūn zhuāng ér nǚ gè dāng jiā tóng sūn wèi jiě gòng gēng zhī yě bàng sāng yīn xué zhòng guā', // 100 昼出耘田
 'zhì zǐ jīn pén tuō xiǎo bīng cǎi sī chuān qǔ dāng yín zhēng qiāo chéng yù qìng chuān lín xiǎng hū zuò bō lí suì dì shēng', // 101 稚子金盆
 'cǎo mǎn chí táng shuǐ mǎn bēi shān xián luò rì jìn hán yī mù tóng guī qù héng niú bèi duǎn dí wú qiāng xìn kǒu chuī', // 102 草满池塘
 'qīng hǎi cháng yún àn xuě shān gū chéng yáo wàng yù mén guān huáng shā bǎi zhàn chuān jīn jiǎ bù pò lóu lán zhōng bù huán', // 103 青海长云
 'sān wàn lǐ hé dōng rù hǎi wǔ qiān rèn yuè shàng mó tiān yí mín lèi jǐn hú chén lǐ nán wàng wáng shī yòu yī nián', // 104 三万里河
 'jiàn wài hū chuán shōu jì běi chū wén tì lèi mǎn yī cháng què kàn qī zǐ chóu hé zài màn juǎn shī shū xǐ yù kuáng bái rì fàng gē xū zòng jiǔ qīng chūn zuò bàn hǎo huán xiāng jí cóng bā xiá chuān wū xiá biàn xià xiāng yáng xiàng luò yáng', // 105 剑外忽传
 'lǜ biàn shān yuán bái mǎn chuān zǐ guī shēng lǐ yǔ rú yān xiāng cūn sì yuè xián rén shǎo cái liǎo cán sāng yòu chā tián', // 106 绿遍山原
 'yí zhōu bó yān zhǔ rì mù kè chóu xīn yě kuàng tiān dī shù jiāng qīng yuè jìn rén', // 107 移舟泊烟
 'hēi yún fān mò wèi zhē shān bái yǔ tiào zhū luàn rù chuán juǎn dì fēng lái hū chuī sàn wàng hú lóu xià shuǐ rú tiān', // 108 黑云翻墨
 'zuó yè jiāng biān chūn shuǐ shēng méng chōng jù jiàn yī máo qīng xiàng lái wǎng fèi tuī yí lì cǐ rì zhōng liú zì zài xíng', // 109 昨夜江边
 'wèi chéng zhāo yǔ yì qīng chén kè shè qīng qīng liǔ sè xīn quàn jūn gèng jǐn yī bēi jiǔ xī chū yáng guān wú gù rén', // 110 渭城朝雨
 'jiǔ qū huáng hé wàn lǐ shā làng táo fēng bǒ zì tiān yá rú jīn zhí shàng yín hé qù tóng dào qiān niú zhī nǚ jiā', // 111 九曲黄河
 'qiān lǐ yīng tí lǜ yìng hóng shuǐ cūn shān guō jiǔ qí fēng nán cháo sì bǎi bā shí sì duō shǎo lóu tái yān yǔ zhōng', // 112 千里莺啼
 'máo yán cháng sǎo jìng wú tái huā mù chéng qí shǒu zì zāi yī shuǐ hù tián jiāng lǜ rào liǎng shān pái tà sòng qīng lái', // 113 茅檐长扫
 'gù rén jù jī shǔ yāo wǒ zhì tián jiā lǜ shù cūn biān hé qīng shān guō wài xié kāi xuān miàn cháng pǔ bǎ jiǔ huà sāng má dài dào chóng yáng rì huán lái jiù jú huā', // 114 故人具鸡
 'chūn chéng wú chù bù fēi huā hán shí dōng fēng yù liǔ xié rì mù hàn gōng chuán là zhú qīng yān sàn rù wǔ hóu jiā', // 115 春城无处
 'tiáo tiáo qiān niú xīng jiǎo jiǎo hé hàn nǚ xiān xiān zhuó sù shǒu zhá zhá nòng jī zhù zhōng rì bù chéng zhāng qì tì líng rú yǔ hé hàn qīng qiě qiǎn xiāng qù fù jǐ xǔ yíng yíng yī shuǐ jiān mò mò bù dé yǔ', // 116 迢迢牵牛
 'zhōng tíng dì bái shù qī yā lěng lù wú shēng shī guì huā jīn yè yuè míng rén jǐn wàng bù zhī qiū sī luò shéi jiā', // 117 中庭地白
 'qīng qīng yuán zhōng kuí zhāo lù dài rì xī yáng chūn bù dé zé wàn wù shēng guāng huī cháng kǒng qiū jié zhì kūn huáng huā yè shuāi bǎi chuān dōng dào hǎi hé shí fù xī guī shào zhuàng bù nǔ lì lǎo dà tú shāng bēi', // 118 青青园中
 'dà mò shā rú xuě yān shān yuè sì gōu hé dāng jīn luò nǎo kuài zǒu tà qīng qiū', // 119 大漠沙如
 'qiān chuí wàn záo chū shēn shān liè huǒ fén shāo ruò děng xián fěn gǔ suì shēn hún bù pà yào liú qīng bái zài rén jiān', // 120 千锤万凿
 'yǎo dìng qīng shān bù fàng sōng lì gēn yuán zài pò yán zhōng qiān mó wàn jī hái jiān jìng rèn ěr dōng xī nán běi fēng', // 121 咬定青山
 'xī wǒ wǎng yǐ yáng liǔ yī yī jīn wǒ lái sī yù xuě fēi fēi xíng dào chí chí zài kě zài jī wǒ xīn shāng bēi mò zhī wǒ āi', // 122 昔我往矣
 'jīng kǒu guā zhōu yī shuǐ jiān zhōng shān zhǐ gé shù chóng shān chūn fēng yòu lǜ jiāng nán àn míng yuè hé shí zhào wǒ huán', // 123 京口瓜洲
 'yīng lián jī chǐ yìn cāng tái xiǎo kòu chái fēi jiǔ bù kāi chūn sè mǎn yuán guān bù zhù yī zhī hóng xìng chū qiáng lái', // 124 应怜屐齿
 'shuǐ shì yǎn bō héng shān shì méi fēng jù yù wèn xíng rén qù nǎ biān méi yǎn yíng yíng chù cái shǐ sòng chūn guī yòu sòng jūn guī qù ruò dào jiāng nán gǎn shàng chūn qiān wàn hé chūn zhù', // 125 水是眼波
 'chūn guī hé chù jì mò wú xíng lù ruò yǒu rén zhī chūn qù chù huàn qǔ guī lái tóng zhù chūn wú zōng jì shéi zhī chú fēi wèn qǔ huáng lí bǎi zhuàn wú rén néng jiě yīn fēng fēi guò qiáng wēi', // 126 春归何处
 'chuí ruí yǐn qīng lù liú xiǎng chū shū tóng jū gāo shēng zì yuǎn fēi shì jiè qiū fēng', // 127 垂緌饮清
 'shān yī chéng shuǐ yī chéng shēn xiàng yú guān nà pàn xíng yè shēn qiān zhàng dēng fēng yī gēng xuě yī gēng guā suì xiāng xīn mèng bù chéng gù yuán wú cǐ shēng', // 128 山一程水
 'shèng rì xún fāng sì shuǐ bīn wú biān guāng jǐng yī shí xīn děng xián shí dé dōng fēng miàn wàn zǐ qiān hóng zǒng shì chūn', // 129 胜日寻芳
 'shǎo xiǎo lí jiā lǎo dà huí xiāng yīn wú gǎi bìn máo shuāi ér tóng xiāng jiàn bù xiāng shí xiào wèn kè cóng hé chù lái', // 130 少小离家
 'yī qù èr sān lǐ yān cūn sì wǔ jiā tíng tái liù qī zuò bā jiǔ shí zhī huā', // 131 一去二三
 'é méi shān yuè bàn lún qiū yǐng rù píng qiāng jiāng shuǐ liú yè fā qīng xī xiàng sān xiá sī jūn bù jiàn xià yú zhōu', // 132 峨眉山月
 'yún dàn fēng qīng jìn wǔ tiān bàng huā suí liǔ guò qián chuān shí rén bù shí yú xīn lè jiāng wèi tōu xián xué shǎo nián', // 133 云淡风轻
 'míng rì fù míng rì míng rì hé qí duō wǒ shēng dài míng rì wàn shì chéng cuō tuó shì rén ruò bèi míng rì lěi chūn qù qiū lái lǎo jiāng zhì zhāo kàn shuǐ dōng liú mù kàn rì xī zhuì bǎi nián míng rì néng jǐ hé qǐng jūn tīng wǒ míng rì gē', // 134 明日复明
 'xīn kǔ zāo féng qǐ yī jīng gān gē liáo luò sì zhōu xīng shān hé pò suì fēng piāo xù shēn shì fú chén yǔ dǎ píng huáng kǒng tān tóu shuō huáng kǒng líng dīng yáng lǐ tàn líng dīng rén shēng zì gǔ shéi wú sǐ liú qǔ dān xīn zhào hàn qīng', // 135 辛苦遭逢
 'yī suō yī lì yī piān zhōu yī zhàng sī lún yī cùn gōu yī qǔ gāo gē yī zūn jiǔ yī rén dú diào yī jiāng qiū', // 136 一蓑一笠
 'xián jū shǎo lín bìng cǎo jìng rù huāng yuán niǎo sù chí biān shù sēng qiāo yuè xià mén guò qiáo fēn yě sè yí shí dòng yún gēn zàn qù huán lái cǐ yōu qī bù fù yán', // 137 闲居少邻
 'dà fēng qǐ xī yún fēi yáng wēi jiā hǎi nèi xī guī gù xiāng ān dé měng shì xī shǒu sì fāng', // 138 大风起兮
 'gǔ rén xué wèn wú yí lì shǎo zhuàng gōng fū lǎo shǐ chéng zhǐ shàng dé lái zhōng jué qiǎn jué zhī cǐ shì yào gōng xíng', // 139 古人学问
 'lín àn cǎo jīng fēng jiāng jūn yè yǐn gōng píng míng xún bái yǔ mò zài shí léng zhōng', // 140 林暗草惊
 'rì mù cāng shān yuǎn tiān hán bái wū pín chái mén wén quǎn fèi fēng xuě yè guī rén', // 141 日暮苍山
 'dú zuò yōu huáng lǐ tán qín fù cháng xiào shēn lín rén bù zhī míng yuè lái xiāng zhào', // 142 独坐幽篁
 'gǔ mù yīn zhōng jì duǎn péng zhàng lí fú wǒ guò qiáo dōng zhān yī yù shī xìng huā yǔ chuī miàn bù hán yáng liǔ fēng', // 143 古木阴中
 'chén qǐ dòng zhēng duó kè xíng bēi gù xiāng jī shēng máo diàn yuè rén jì bǎn qiáo shuāng hú yè luò shān lù zhǐ huā míng yì qiáng yīn sī dù líng mèng fú yàn mǎn huí táng', // 144 晨起动征
]
export const syllables=tones.map(t=>t.split(' '))
