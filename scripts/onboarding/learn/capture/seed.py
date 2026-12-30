"""SQL for the film's own video: a drawn scene, our own six lines in the eleven study languages, their
translations and the readings. Run against the throwaway database of build.sh only."""
import json
T={
"en":["Good morning! How are you today?","There's a little café in front of the station.","I drink coffee here every morning.","The staff always welcome me with a smile.","I love watching the trains from the window.","Right, I'm off!"],
"es":["¡Buenos días! ¿Cómo estás hoy?","Hay una pequeña cafetería delante de la estación.","Tomo café aquí todas las mañanas.","El personal siempre me recibe con una sonrisa.","Me encanta ver pasar los trenes desde la ventana.","Bueno, ¡me voy!"],
"vi":["Chào buổi sáng! Hôm nay bạn thế nào?","Trước nhà ga có một quán cà phê nhỏ.","Sáng nào mình cũng uống cà phê ở đây.","Nhân viên quán lúc nào cũng tươi cười đón mình.","Mình thích ngắm tàu chạy qua cửa sổ.","Thôi, mình đi đây!"],
"zh":["早上好！你今天怎么样？","车站前面有一家小咖啡馆。","我每天早上都在这里喝咖啡。","店员总是笑着欢迎我。","我喜欢从窗边看电车。","那我走啦！"],
"ja":["おはよう！今日の調子はどう？","駅の前に、小さな喫茶店があるよ。","毎朝、ここでコーヒーを飲むんだ。","お店の人は、いつも笑顔で迎えてくれるんだ。","窓から電車を見るのが好きなんだ。","じゃあ、行ってきます。"],
"ko":["좋은 아침! 오늘 기분이 어때?","역 앞에 작은 카페가 있어.","난 매일 아침 여기서 커피를 마셔.","직원들은 언제나 웃는 얼굴로 맞아 줘.","창밖으로 기차를 보는 게 좋아.","그럼 다녀올게!"],
"ru":["Доброе утро! Как у тебя сегодня дела?","Перед станцией есть маленькое кафе.","Каждое утро я пью здесь кофе.","Сотрудники всегда встречают меня с улыбкой.","Мне нравится смотреть из окна на поезда.","Ну всё, мне пора!"],
"fr":["Bonjour ! Comment vas-tu aujourd’hui ?","Il y a un petit café devant la gare.","Je prends un café ici tous les matins.","Le personnel m’accueille toujours avec le sourire.","J’aime regarder les trains par la fenêtre.","Bon, j’y vais !"],
"de":["Guten Morgen! Wie geht es dir heute?","Vor dem Bahnhof gibt es ein kleines Café.","Hier trinke ich jeden Morgen Kaffee.","Das Personal begrüßt mich immer mit einem Lächeln.","Ich sehe gern vom Fenster aus den Zügen zu.","Also, ich bin dann mal weg!"],
"pt":["Bom dia! Como você está hoje?","Tem um pequeno café em frente à estação.","Tomo café aqui todas as manhãs.","Os atendentes sempre me recebem com um sorriso.","Gosto de ver os trens pela janela.","Bom, já vou!"],
"it":["Buongiorno! Come stai oggi?","C’è un piccolo bar davanti alla stazione.","Prendo il caffè qui ogni mattina.","Il personale mi accoglie sempre con un sorriso.","Mi piace guardare i treni dalla finestra.","Bene, io vado!"]}
times=[(1000,5200),(5600,9800),(10200,14000),(14400,19000),(19400,23600),(24000,26800)]
segs=lambda ls:[{"startMs":a,"endMs":b,"text":t} for (a,b),t in zip(times,ls)]
rd=[[("おはよう！",0),("今日","きょう"),("の",0),("調子","ちょうし"),("はどう？",0)],
[("駅","えき"),("の",0),("前","まえ"),("に、",0),("小","ちい"),("さな",0),("喫茶店","きっさてん"),("があるよ。",0)],
[("毎朝","まいあさ"),("、ここでコーヒーを",0),("飲","の"),("むんだ。",0)],
[("お",0),("店","みせ"),("の",0),("人","ひと"),("は、いつも",0),("笑顔","えがお"),("で",0),("迎","むか"),("えてくれるんだ。",0)],
[("窓","まど"),("から",0),("電車","でんしゃ"),("を",0),("見","み"),("るのが",0),("好","す"),("きなんだ。",0)],
[("じゃあ、",0),("行","い"),("ってきます。",0)]]
rd=[{"pieces":[{"text":t,"readings":({"kana":k,"pinyin":None,"zhuyin":None} if k else None),"uncertain":False} for t,k in l]} for l in rd]
assert [''.join(p["text"] for p in l["pieces"]) for l in rd]==T["ja"]
q=lambda o:"'"+json.dumps(o,ensure_ascii=False).replace("'","''")+"'"
V="(select id from video_source where youtube_video_id='trellisDay1')"
print("insert into video_source(youtube_video_id,title,channel_name,created_at,updated_at,duration_seconds) values('trellisDay1','A morning by the station','Trellis sample',now(),now(),28) on conflict do nothing;")
for c,ls in T.items():
    print(f"insert into video_transcript(video_source_id,requested_language,status,track_kind,source_language,segments,translation,requested_at,completed_at,version) values({V},'{c}','READY','MANUAL','{c}',{q(segs(ls))},'[]',now(),now(),1);")
    tgt="vi" if c=="en" else "en"
    print(f"insert into video_transcript_translation(transcript_id,target_language,engine,segments,created_at) select id,'{tgt}','SERVER_MACHINE',{q(segs(T[tgt]))},now() from video_transcript where video_source_id={V} and requested_language='{c}';")
print(f"insert into video_transcript_reading(transcript_id,status,engine_version,requested_engine_version,lines,requested_at,completed_at,version) select id,'READY',1,1,{q(rd)},now(),now(),1 from video_transcript where video_source_id={V} and requested_language='ja';")
zh_pinyin=["zǎoshang hǎo! nǐ jīntiān zěnmeyàng?","chēzhàn qiánmiàn yǒu yì jiā xiǎo kāfēiguǎn.","wǒ měitiān zǎoshang dōu zài zhèlǐ hē kāfēi.","diànyuán zǒngshì xiàozhe huānyíng wǒ.","wǒ xǐhuan cóng chuāng biān kàn diànchē.","nà wǒ zǒu la!"]
zh=[{"pieces":[{"text":t,"readings":{"kana":None,"pinyin":p,"zhuyin":None},"uncertain":False}]} for t,p in zip(T["zh"],zh_pinyin)]
print(f"insert into video_transcript_reading(transcript_id,status,engine_version,requested_engine_version,lines,requested_at,completed_at,version) select id,'READY',1,1,{q(zh)},now(),now(),1 from video_transcript where video_source_id={V} and requested_language='zh';")
