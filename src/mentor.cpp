#include "mentor.h"
#include "coach.h"
#include "session.h"
#include "relink.h"
#include "sbcheck.h"
#include "phrases.h"
#include "track/beats.h"
#include "party.h"
#include "timing.h"
#include "track/keyutils.h"
#include <QtWidgets>
#include <QtSql>
#include "control/controlproxy.h"
#include "controllers/controller.h"
#include "controllers/controllermanager.h"
#include "coreservices.h"
#include "mixer/basetrackplayer.h"
#include "mixer/playermanager.h"
#include "recording/recordingmanager.h"
#include "track/track.h"
#include "util/cmdlineargs.h"

namespace {
QJsonDocument resource(QString name) {
    QFile file(":/studio/"+name+".json");
    if (!file.open(QIODevice::ReadOnly)) return {};
    return QJsonDocument::fromJson(file.readAll());
}
QString eqGroup(const QString& g) {
    return QString("[EqualizerRack1_%1_Effect1]").arg(g);
}
QString group(int d) {return d==0 ? "[Channel1]" : "[Channel2]";}
QLabel* label(QVBoxLayout* layout, QString text = {}) {
    auto* l = new QLabel(text);
    l->setWordWrap(true);
    l->setTextFormat(Qt::PlainText);
    layout->addWidget(l);
    return l;
}
QHBoxLayout* row(QVBoxLayout* layout) {
    auto* h = new QHBoxLayout;
    layout->addLayout(h);
    return h;
}
template<class Fn>
QPushButton* button(QLayout* layout, QString title, Fn fn) {
    auto* b = new QPushButton(title);
    b->setAutoDefault(false);
    layout->addWidget(b);
    QObject::connect(b, &QPushButton::clicked, b, fn);
    return b;
}
}

struct Mentor::Studio {
    Mentor* ui;
    std::shared_ptr<mixxx::CoreServices> core;
    QMap<QString,ControlProxy*> controls;
    QJsonArray courses = resource("lessons")["courses"].toArray();
    QJsonArray tracks = resource("tracks").array();
    QDir dir{CmdlineArgs::Instance().getSettingsPath()};
    QSqlDatabase db = QSqlDatabase::addDatabase("QSQLITE","mentor");
    QElapsedTimer clock;
    qint64 last = 0, since = 0, started = 0;
    dm::Frame prev;
    dm::Judge judge;
    dm::TimingTracker timing;
    QLabel* lastTiming;
    QPushButton* suggested;
    int suggestedId=-1;
    QStringList paths;
    QString recording;
    int step = 0;

    QComboBox *course = new QComboBox, *help = new QComboBox;
    QTabWidget* pages = new QTabWidget;
    QListWidget *timeline = new QListWidget, *set = new QListWidget;
    QSlider *fade = new QSlider(Qt::Horizontal);
    QLabel *device, *instruction, *hint, *meter, *readout, *status, *position;
    QPushButton *confirm, *tip;
    QCheckBox* isolate=new QCheckBox("Isolate DDJ-SB input");
    QLabel *checkPrompt,*checkRange;
    QProgressBar* checked=new QProgressBar;
    QComboBox* energyGoal=new QComboBox;
    QLabel *clocks[2], *partyNote, *plannerNote;
    QPushButton *stage[2], *nextTrack;
    QHash<QString,QPair<double,int>> metadata;
    QMap<QString,QPushButton*> diagram;

    double value(QString g, QString key) {
        auto& proxy = controls[g+key];
        if (!proxy) proxy = new ControlProxy(g,key,ui);
        return proxy->get();
    }
    void put(QString g, QString key, double v) {
        value(g,key);
        controls[g+key]->set(v);
    }
    struct Grid {
        QString path;
        mixxx::BeatsPointer source;
        double duration=0;
        dm::PhraseMap map;
    } grids[2];
    QProgressBar* sections[2];
    QPushButton *anchor[2], *jump[2], *gridCheck[2];
    void mapTrack(int d,dm::Deck& result,const mixxx::BeatsPointer& beats) {
        auto& grid=grids[d];
        if(grid.path!=result.path || grid.source!=beats || grid.duration!=result.duration){
            grid={result.path,beats,result.duration,{}};
            auto& map=grid.map;
            if(result.practice>=0 && result.duration>0){
                for(int i=0;i<128;++i)map.beats.push_back(i*result.duration/128);
                map.marked=true;
            }else if(beats && beats->getSampleRate().isValid()){
                const double rate=beats->getSampleRate().value();
                auto it=beats->iteratorFrom(mixxx::audio::kStartFramePos);
                for(int i=0;i<200000 && it!=beats->cend();++i,++it){
                    if(!it->isValid())break;
                    const double t=it->value()/rate;
                    if(t>=result.duration || (!map.beats.empty() && t<=map.beats.back()))break;
                    map.beats.push_back(t);
                }
                auto q=query("SELECT seconds FROM downbeats WHERE path=?",{grid.path});
                if(q.next() && map.beats.size()>=2){
                    double at=q.value(0).toDouble();
                    int nearest=map.nearest(at);
                    if(std::abs(map.beats[nearest]-at)<.15){
                        map.origin=nearest;
                        map.marked=true;
                    }
                }
            }
        }
        const auto& map=grid.map;
        if(map.beats.size()<2)return;
        result.grid=true;
        result.marked=map.marked;
        result.beats=map.count(result.position*result.duration);
    }
    void cueGrid(int d,bool markBeat) {
        auto current=deck(d);
        if(current.play || !current.grid)return;
        auto& grid=grids[d];
        if(markBeat){
            if(current.practice>=0)return;
            const auto& map=grid.map;
            const int n=map.nearest(current.position*current.duration);
            if(!query("INSERT OR REPLACE INTO downbeats VALUES(?,?)",{current.path,map.beats[n]}).isActive())return;
            for(auto& other:grids)if(other.path==current.path)other.path.clear();
            status->setText("Beat one saved in DeckMentor. Check the phrasing by ear.");
        }else if(current.marked){
            put(group(d),"playposition",grid.map.beats[grid.map.origin]/current.duration);
        }
    }
    void checkGrid(int d) {
        const auto current=deck(d);
        if(current.play || current.practice>=0 || !current.marked || current.duration<=0)return;
        const auto target=grids[d].map.checkPoint();
        if(!target || *target>=current.duration)return;
        put(group(d),"playposition",*target/current.duration);
        status->setText("Eight bars from beat one. Listen for the kick on the grid. If it drifts, correct the beat grid in Mix.");
    }
    void editGrid(int d) {
        const auto initial=deck(d);
        if(initial.practice>=0 || !initial.grid || initial.play || initial.path.isEmpty()){
            status->setText("Load a personal track with an analysed grid and pause it first.");
            return;
        }
        const auto other=deck(1-d);
        if(other.path==initial.path && other.play){
            status->setText("Pause the same track on both decks before editing its grid.");
            return;
        }
        QDialog dialog(ui);
        dialog.setWindowTitle("Adjust beat grid · "+initial.name);
        auto* layout=new QVBoxLayout(&dialog);
        label(layout,"These controls edit Mixxx's beat grid for this track. Mixxx stores the grid in its library and may write metadata to the file if tag export is enabled. Back up your music first.");
        label(layout,"Pause at a kick and align the nearest beat. Check again eight bars later. If it drifts, adjust BPM in small steps. Re-mark beat one after editing.");
        auto* feedback=label(layout,"Choose an adjustment. Undo uses Mixxx's grid history.");
        auto apply=[this,d,initial,feedback](const QString& key){
            const auto current=deck(d);
            const auto other=deck(1-d);
            if(current.path!=initial.path || current.play || (other.path==current.path && other.play)){
                feedback->setText("The track changed or is playing. Close this window and pause before editing.");
                return;
            }
            auto player=core->getPlayerManager()->getPlayer(group(d));
            auto track=player?player->getLoadedTrack():nullptr;
            if(!track || !track->getBeats()){feedback->setText("No analysed beat grid available.");return;}
            const auto before=track->getBeats();
            put(group(d),key,1);
            put(group(d),key,0);
            const auto after=track->getBeats();
            if(before==after){
                feedback->setText("No change. The grid may be locked or this adjustment may not be supported.");
                return;
            }
            for(auto& grid:grids)if(grid.path==initial.path)grid.path.clear();
            feedback->setText("Grid updated in Mixxx. Check the result and re-mark beat one.");
        };
        button(layout,"Align nearest beat to playhead",[apply]{apply("beats_translate_curpos");});
        auto* shift=row(layout);
        button(shift,"Earlier",[apply]{apply("beats_translate_earlier");});
        button(shift,"Later",[apply]{apply("beats_translate_later");});
        auto* tempo=row(layout);
        button(tempo,"BPM slightly slower",[apply]{apply("beats_adjust_slower");});
        button(tempo,"BPM slightly faster",[apply]{apply("beats_adjust_faster");});
        button(layout,"Undo last grid adjustment",[apply]{apply("beats_undo_adjustment");});
        button(layout,"Close",[&dialog]{dialog.accept();});
        dialog.exec();
    }
    void reflectControls(const dm::Frame& frame) {
        for(int d=0;d<2;++d){
            const auto& state=d?frame.b:frame.a;
            const QString side=d?"B":"A";
            sections[d]->setVisible(help->currentIndex()!=2);
            sections[d]->setValue(state.grid && state.beats>=0?int(state.beats)%32+1:0);
            sections[d]->setFormat(!state.grid?"No beat grid":!state.marked?"Estimated · mark beat 1":dm::phraseText(state.beats));
            anchor[d]->setEnabled(state.grid && !state.play && state.practice<0);
            jump[d]->setEnabled(state.marked && !state.play);
            gridCheck[d]->setEnabled(state.practice<0 && state.marked && !state.play &&
                    grids[d].map.checkPoint().has_value());
            auto light=[this](const QString& key,bool active){
                auto* control=diagram.value(key);
                if(control->property("engaged").toBool()==active)return;
                control->setProperty("engaged",active);
                control->style()->unpolish(control);
                control->style()->polish(control);
                control->update();
            };
            light("play"+side+(d?" phrase":" count"),state.play);
            light("sync"+side,state.sync);
            light("pfl"+side,state.pfl);
            light("low"+side,state.bass<.16);
            light("bass"+side,std::abs(state.bass-1)<.05);
        }
    }

    dm::Deck deck(int d) {
        dm::Deck out;
        auto g = group(d);
        auto player = core->getPlayerManager()->getPlayer(g);
        if (!player) return out;
        auto track = player->getLoadedTrack();
        if (track) {
            out.path = track->getLocation();
            out.name = QFileInfo(out.path).completeBaseName();
            out.practice = paths.indexOf(track->getLocation());
            out.duration = track->getDuration();
            out.rate = value(g,"rate_ratio");
            out.key = int(track->getKey());
            if(out.practice<0)metadata.insert(track->getLocation(),qMakePair(track->getBpm(),out.key));
            else out.key=int(KeyUtils::guessKeyFromText(tracks.at(out.practice)["key"].toString()));
        }
        out.inMix = value(g,"volume")>.1 && !value(g,"mute");
        out.play = value(g,"play")>0;
        out.pfl = value(g,"pfl")>0;
        out.sync = value(g,"sync_enabled")>0;
        out.loop = value(g,"loop_enabled")>0;
        out.bass = value(eqGroup(g),"parameter1");
        out.position = value(g,"playposition");
        if(track)mapTrack(d,out,track->getBeats());
        out.phase = value(g,"beat_distance");
        out.bpm = value(g,"bpm");
        if (out.practice>=0) {
            out.phase = std::fmod(out.position*128,1.);
            out.bpm = tracks.at(out.practice)["bpm"].toDouble()*value(g,"rate_ratio");
        }
        return out;
    }
    dm::Frame snapshot() {
        return {deck(0),deck(1),value("[Master]","crossfader"),
                value("[Main]","peak_indicator")>0,value("[Main]","vu_meter")>.01,
                core->getRecordingManager()->isRecordingActive()};
    }
    QSqlQuery query(QString sql, QVariantList args={}) {
        QSqlQuery q(db);
        q.prepare(sql);
        for (const auto& a : args) q.addBindValue(a);
        if (!q.exec()) status->setText("History unavailable · "+q.lastError().text());
        return q;
    }
    void mark(QString msg) {
        const auto ms = recording.isEmpty() ? -1 : clock.elapsed()-started;
        query("INSERT INTO events VALUES(datetime('now','localtime'),?,?,?)",
              {msg,ms,recording.isEmpty()?QStringLiteral(""):recording});
    }
    void saveTiming(const std::optional<dm::TimingResult>& score) {
        if(!score)return;
        const auto& r=*score;
        const QString note=QString("%1% in time · %2% drift · %3% offset · %4 s · %5%6")
                .arg(r.score()).arg(r.percent(r.drift)).arg(r.percent(r.offset))
                .arg(r.elapsed/1000.,0,'f',1).arg(r.sync?"Sync":"Manual")
                .arg(r.personal?" · Marked personal grid":"");
        const qint64 at=recording.isEmpty()?-1:qMax(qint64(0),r.start-started);
        query("INSERT INTO events VALUES(datetime('now','localtime'),?,?,?)",{note,at,recording});
        query("INSERT OR REPLACE INTO timing(rowid,note,drill) VALUES(1,?,?)",{note,r.drill()});
        query("INSERT INTO attempts VALUES(datetime('now','localtime'),?,?,?,?,?,?,?)",
              {r.score(),r.percent(r.drift),r.percent(r.offset),r.sync?1:0,r.personal?1:0,recording,at});
        query("INSERT INTO recent VALUES(?)",{r.pattern()});
        query("DELETE FROM recent WHERE rowid NOT IN (SELECT rowid FROM recent ORDER BY rowid DESC LIMIT 4)");
        if(at>=0 && r.longest>=1000){
            const auto issue=QString("Replay %1 · %2 s").arg(r.issue==4?"tempo drift":"beat offset")
                    .arg(r.longest/1000.,0,'f',1);
            query("INSERT INTO events VALUES(datetime('now','localtime'),?,?,?)",
                    {issue,qMax(qint64(0),r.issueAt-started),recording});
        }
        if(pages->currentIndex()==2)review();
    }
    void review() {
        auto latest=query("SELECT note, drill FROM timing ORDER BY rowid DESC LIMIT 1");
        suggestedId=-1;
        if(latest.next()){
            lastTiming->setText("Latest scored blend\n"+latest.value(0).toString());
            suggestedId=latest.value(1).toInt();
            auto pattern=query("SELECT drill,count(*),(SELECT count(*) FROM recent) FROM recent "
                               "WHERE drill IN (4,7) GROUP BY drill HAVING count(*)>=3");
            if(pattern.next()){
                suggestedId=pattern.value(0).toInt();
                lastTiming->setText(lastTiming->text()+QString("\n%1 of last %2 · %3")
                        .arg(pattern.value(1).toInt()).arg(pattern.value(2).toInt())
                        .arg(suggestedId==4?"Tempo drift. Match speeds first.":"Beat offset. Try a short jog nudge."));
            }
        }else lastTiming->setText("Blend practice tracks or marked local tracks for at least two seconds to see a timing score.");
        suggested->setVisible(suggestedId>=0 && suggestedId<courses.size());
        if(suggestedId>=0 && suggestedId<courses.size())
            suggested->setText("Practise · "+courses.at(suggestedId)["name"].toString());
        timeline->clear();
        auto q=query("SELECT * FROM events ORDER BY rowid DESC LIMIT 300");
        while (q.next()) {
            const int t=q.value(2).toInt()/1000;
            auto stamp=q.value(3).toString().isEmpty()?q.value(0).toString():
                    QString("%1m %2s").arg(t/60).arg(t%60);
            auto* item=new QListWidgetItem(stamp+"   "+q.value(1).toString(),timeline);
            item->setData(Qt::UserRole,q.value(3));
            item->setData(Qt::UserRole+1,t);
        }
    }
    void compareAttempts() {
        QDialog dialog(ui);
        dialog.setWindowTitle("Compare recent transitions");
        dialog.resize(520,420);
        auto* layout=new QVBoxLayout(&dialog);
        label(layout,"Recent scored blends · Newest first. Each score is the share of the overlap with the beats aligned. Listen back for phrasing and sound.");
        auto* list=new QListWidget;
        list->setObjectName("attemptList");
        layout->addWidget(list);
        auto q=query("SELECT stamp,score,drift,offset,sync,personal,recording,ms FROM attempts ORDER BY rowid DESC LIMIT 12");
        while(q.next()){
            const auto text=QString("%1   ·   %2% in time\n%3% drift  ·  %4% offset  ·  %5%6")
                    .arg(q.value(0).toString()).arg(q.value(1).toInt()).arg(q.value(2).toInt())
                    .arg(q.value(3).toInt()).arg(q.value(4).toBool()?"Sync":"Manual")
                    .arg(q.value(5).toBool()?"  ·  Personal grid":"  ·  Practice");
            auto* item=new QListWidgetItem(text,list);
            item->setData(Qt::UserRole,q.value(6));
            item->setData(Qt::UserRole+1,q.value(7).toLongLong()/1000);
        }
        if(!list->count())label(layout,"No new scored blends yet. Earlier summary scores remain in Timeline.");
        else list->setCurrentRow(0);
        auto* replayFeedback=label(layout,"Select an attempt with a recording to cue it on A.");
        replayFeedback->setObjectName("attemptFeedback");
        button(layout,"Cue selected recording on A",[this,list,&dialog,replayFeedback]{
            auto* item=list->currentItem();
            if(!item)return;
            const auto path=item->data(Qt::UserRole).toString();
            if(path.isEmpty() || !QFileInfo(path).isFile() || prev.recording || value(group(0),"play")>0){
                replayFeedback->setText("Recording unavailable or A is playing. Stop recording, pause A and check the file.");
                return;
            }
            const int seconds=item->data(Qt::UserRole+1).toInt();
            dialog.accept();
            cueReplay(path,seconds);
        });
        button(layout,"Close",[&dialog]{dialog.accept();});
        dialog.exec();
    }
    void load(QString path, int d) {
        if (path.isEmpty()) return;
        if (value(group(d),"play")>0 || !QFileInfo::exists(path) || path==recording) {
            status->setText("Pause the target deck and choose an available, finished file.");
            return;
        }
        core->getPlayerManager()->slotLoadLocationToPlayer(path,group(d),false);
        status->setText("Requested "+QFileInfo(path).fileName()+" on "+(d?"B":"A"));
    }
    void replay() {
        auto* item=timeline->currentItem();
        if(item)cueReplay(item->data(Qt::UserRole).toString(),item->data(Qt::UserRole+1).toInt());
    }
    void cueReplay(const QString& path,int eventSeconds) {
        if (path.isEmpty() || !QFileInfo(path).isFile() || prev.recording || value(group(0),"play")>0) {
            status->setText("Choose an available recorded marker, stop recording and pause A first.");
            return;
        }
        load(path,0);
        const int seconds=qMax(0,eventSeconds-5);
        auto* waiter=new QTimer(ui);
        QObject::connect(waiter,&QTimer::timeout,ui,[this,path,seconds,waiter,tries=0]() mutable {
            auto p=core->getPlayerManager()->getPlayer(group(0));
            auto t=p?p->getLoadedTrack():nullptr;
            if (t && t->getLocation()==path && t->getDuration()>0 && !value(group(0),"play")) {
                put(group(0),"playposition",seconds/t->getDuration());
                status->setText("Press Play on A to listen from five seconds before the event.");
            } else if (++tries<50) return;
            else status->setText("Could not cue the recording. Check the file and try again.");
            waiter->stop();
            waiter->deleteLater();
        });
        waiter->start(100);
    }
    int index() const {return course->currentData().toInt();}
    QJsonArray steps() const {return courses.at(index())["steps"].toArray();}
    QJsonArray current() const {return steps().at(step).toArray();}
    QString rule() const {return current().at(0).toString();}
    void openExercise(int id) {
        if(id<0 || id>=courses.size())return;
        choose(courses.at(id)["drill"].toBool());
        course->setCurrentIndex(course->findData(id));
        pages->setCurrentIndex(0);
    }
    void paintStep() {
        const bool done=step>=steps().size();
        position->setText(done?"SESSION COMPLETE":QString("STEP  %1 / %2    ·    %3")
                .arg(step+1).arg(steps().size()).arg(courses.at(index())["stage"].toString()));
        instruction->setText(done?"Nice work. Repeat without hints or pick the next lesson.":current().at(1).toString());
        hint->setText(current().at(2).toString());
        hint->hide();
        tip->setVisible(!done);
        const auto target=rule()=="ownLaunch" ? QString("playB") :
                rule()=="ownTempo" ? QString("playA") : rule();
        const bool mixing=rule()=="ownCue" || rule()=="ownHold" || rule()=="ownFinish" ||
                rule()=="left" || rule()=="middle" || rule()=="right";
        fade->setStyleSheet(mixing && help->currentIndex()==0?"border:1px solid #68ebce;":"");
        confirm->setVisible(done || rule()=="check");
        confirm->setText(done?(index()+1<courses.size()?"Next lesson":"View progress"):"Checked");
        for (auto it=diagram.begin();it!=diagram.end();++it) {
            const bool active = it.key().split(' ').contains(target) && help->currentIndex()==0;
            it.value()->setStyleSheet(active?"background:#6af5cc;color:#101722;":"");
        }
    }
    void reset() {
        step=0;
        judge={};
        since=clock.elapsed();
        paintStep();
    }
    void advance() {
        if (step>=steps().size()) {
            if(index()+1<courses.size())openExercise(index()+1);
            else pages->setCurrentIndex(4);
            return;
        }
        ++step;
        judge={};
        since=clock.elapsed();
        if (step==steps().size()) {
            mark("Completed · "+course->currentText());
            query("INSERT INTO progress VALUES(?,datetime('now'))",{index()});
        }
        paintStep();
    }
    void choose(bool practice) {

        const QSignalBlocker guard(course);
        course->clear();
        for (int i=0;i<courses.size();++i) {
            auto c=courses.at(i);
            if (practice!=c["drill"].toBool()) continue;
            auto q=query("SELECT count(*) FROM progress WHERE id=?",{i});
            const bool passed=q.next() && q.value(0).toInt()>0;
            course->addItem((passed?QString("✓  "):QString())+c["name"].toString(),i);
        }
        reset();
    }
    void tick() {
        const qint64 now=clock.elapsed();
        const auto f=snapshot();
        if(f.recording!=prev.recording || (f.recording && recording!=core->getRecordingManager()->getRecordingLocation()))
            saveTiming(timing.finish());
        if (f.recording && (!prev.recording || recording!=core->getRecordingManager()->getRecordingLocation())) {
            started=now;
            recording=core->getRecordingManager()->getRecordingLocation();
            mark("Recording started");
        }
        if (!f.recording && prev.recording) {
            mark("Recording ended");
            recording.clear();
        }
        saveTiming(timing.sample(f,now));
        if (f.peak && !prev.peak) mark("Peak · reduce gain, try Headroom");
        if (f.a.play && !prev.a.play) mark("A started · "+f.a.name);
        if (f.b.play && !prev.b.play) {
            mark("B started · "+f.b.name);
            if (f.a.play && f.a.practice>=0)
                mark(QString("A phrase offset · %1 beats").arg(f.boundary(),0,'f',1));
        }
        if (f.recording) {
            if (f.both() && !prev.both()) mark("Overlap · listen for competing bass");
            if (!f.both() && prev.both()) mark("Overlap ended");
            if ((f.fade>.9 && prev.fade<=.9)||(f.fade<-.9 && prev.fade>=-.9))
                mark(f.fade>0?"Faded to B":"Faded to A");
            if (f.b.pfl!=prev.b.pfl) mark(f.b.pfl?"B cue on":"B cue off");
            if (f.b.sync!=prev.b.sync) mark(f.b.sync?"B Sync on":"B Sync off");
            if ((f.a.bass<.16)!=(prev.a.bass<.16) || (f.b.bass<.16)!=(prev.b.bass<.16))
                mark(QString("LOW   A %1   B %2").arg(f.a.bass,0,'f',2).arg(f.b.bass,0,'f',2));
        }
        if (ui->isVisible()) {
            ui->setWindowTitle(f.recording?"DeckMentor   /   ● Recording":"DeckMentor   /   Pioneer DDJ-SB");
            if (!fade->isSliderDown()) {
                QSignalBlocker guard(fade);
                fade->setValue(qRound(f.fade*100));
            }
            auto info=[](const dm::Deck& d){
                return QString("%1 %2  %3").arg(d.play?"▶":"Ⅱ",d.name.left(15)).arg(d.bpm,0,'f',1);
            };
            if(pages->currentIndex()==0)reflectControls(f);
            if(pages->currentIndex()==3)updateParty(f);
            if(pages->currentIndex()==1)plannerNote->setText(set->currentItem()?
                    adviceFor(set->currentItem(),f):"Choose a track to plan your transition.");
            readout->setText(help->currentIndex()==2 && pages->currentIndex()==0?"Ear training · listen for double kicks":
                    QString("A   %1     /     B   %2").arg(info(f.a),info(f.b)));
            QString msg;
            if (f.peak) msg="Peak detected · lower gain";
            else if (judge.missed) msg="Missed the phrase · pause B and cue it again";
            else if (rule().startsWith("own") && rule()!="ownGrid" &&
                    (f.a.sync || f.b.sync || f.a.loop || f.b.loop)) msg="Disable Sync and loops on both decks";
            else if ((rule()=="align" && (f.a.practice<0 || f.b.practice<0)) ||
                    (rule()=="phrase" && f.a.practice<0)) msg="Load the practice tracks to check timing";
            else if (help->currentIndex()!=2 && f.a.play && f.a.practice>=0)
                msg=QString("Bar %1 / 8    •    Beat %2 / 4").arg(int(f.a.position*32)%8+1).arg(int(f.a.position*128)%4+1);
            if (judge.held>0) msg+=QString("     Held %1").arg(judge.held,0,'f',1);
            meter->setText(msg);
            if (pages->currentIndex()==0 && now-since>400 &&
                    judge.pass(rule(),f,prev,(now-last)/1000.)) advance();
            if(isolate->isChecked()){
                const auto r=dm::sbCheck.read();
                checked->setValue(r.step);
                checkPrompt->setText(r.prompt());
                checkRange->setText(r.last<0?"":QString("Input %1   ·   Range %2–%3 of 127").arg(r.last).arg(r.low).arg(r.high));
            }
            if (now/1500!=last/1500) {
                ControllerManager* manager=core->getControllerManager().get();
                QPointer<QLabel> display(device);
                QMetaObject::invokeMethod(manager,[manager,display]{
                    QStringList names;
                    for(auto* c:manager->getControllers())
                        if(c->isOpen()) names<<c->getName();
                    QMetaObject::invokeMethod(qApp,[display,names]{
                        dm::sbCheck.checkConnection(names);
                        if(display) display->setText(names.isEmpty()?"On-screen controls   /   No open controller":names.join(" · "));
                    },Qt::QueuedConnection);
                },Qt::QueuedConnection);
            }
        }
        prev=f;
        last=now;
    }
    void controller(QVBoxLayout* layout) {
        auto* h=row(layout);
        for (int d=0;d<2;d++) {
            auto* column=new QVBoxLayout;
            h->addLayout(column);
            const QString g=group(d), side=d?"B":"A";
            auto* jog=button(column,side+"   ◉   Jog", [this,d]{
                hint->setText("Use the outer rim for a temporary tempo nudge. In vinyl mode the top surface can stop the track. Shift modifies jog sensitivity.");
                hint->show();
            });
            jog->setStyleSheet("border-radius:18px;background:#273651;border:2px solid #506286;");
            jog->setMinimumHeight(42);
            sections[d]=new QProgressBar;
            sections[d]->setRange(0,32);
            sections[d]->setAlignment(Qt::AlignCenter);
            sections[d]->setAccessibleName(side+" phrase");
            column->addWidget(sections[d]);
            auto* beat=row(column);
            anchor[d]=button(beat,"Mark 1",[this,d]{cueGrid(d,true);});
            jump[d]=button(beat,"Go to 1",[this,d]{cueGrid(d,false);});
            gridCheck[d]=button(beat,"Check +8",[this,d]{checkGrid(d);});
            anchor[d]->setToolTip("Pause at a phrase start. Save the nearest analyzed beat as beat one.");
            jump[d]->setToolTip("Cue the marked beat while paused.");
            gridCheck[d]->setToolTip("Jump eight bars ahead to check whether kicks still align. Pause first.");
            auto* knobs=row(column);
            diagram["low"+side]=button(knobs,"LOW −",[this,g]{put(eqGroup(g),"parameter1",0);});
            diagram["bass"+side]=button(knobs,"12:00",[this,g]{put(eqGroup(g),"parameter1",1);});
            auto* pads=row(column);
            diagram["pfl"+side]=button(pads,"PFL",[this,g]{put(g,"pfl",!value(g,"pfl"));});
            diagram["sync"+side]=button(pads,"Sync",[this,g]{put(g,"sync_enabled",!value(g,"sync_enabled"));});
            diagram["play"+side+(d?" phrase":" count")]=button(pads,"▶  Ⅱ",[this,g]{put(g,"play",!value(g,"play"));});
        }
        auto* editing=row(layout);
        for(int d=0;d<2;++d)button(editing,d?"Edit B grid":"Edit A grid",[this,d]{editGrid(d);});
        fade->setRange(-100,100);
        fade->setAccessibleName("Crossfader");
        auto* strip=row(layout);
        strip->addWidget(new QLabel("A"));
        strip->addWidget(fade);
        strip->addWidget(new QLabel("B"));
        QObject::connect(fade,&QSlider::valueChanged,ui,[this](int v){put("[Master]","crossfader",v/100.);});
        meter=label(layout);
    }

    void party(QVBoxLayout* layout) {
        auto* times=row(layout);
        for (int d=0;d<2;++d) {
            clocks[d]=new QLabel;
            clocks[d]->setAlignment(Qt::AlignCenter);
            times->addWidget(clocks[d]);
        }
        label(layout,"UP NEXT    /    Select a track, then load a paused deck.")->setObjectName("accent");
        auto* queue=new QListView;
        queue->setModel(set->model());
        queue->setSelectionModel(set->selectionModel());
        queue->setEditTriggers(QAbstractItemView::NoEditTriggers);
        queue->setAlternatingRowColors(true);
        layout->addWidget(queue);
        auto* actions=row(layout);
        for(int d=0;d<2;++d) {
            stage[d]=button(actions,d?"Load B":"Load A",[this,d]{
                if (auto* item=set->currentItem()) load(item->data(Qt::UserRole).toString(),d);
            });
            stage[d]->setEnabled(false);
        }
        nextTrack=button(actions,"Next ↓",[this,queue]{
            const int next=set->currentRow()+1;
            if(next<set->count()) {
                set->setCurrentRow(next);
                queue->scrollTo(queue->currentIndex());
            }
        });
        auto* choices=row(layout);
        energyGoal->addItem("Hold energy",0);
        energyGoal->addItem("Build energy",1);
        energyGoal->addItem("Ease off",-1);
        choices->addWidget(energyGoal);
        button(choices,"Suggest track",[this,queue]{
            const auto f=snapshot();
            const auto& live=f.a.play?f.a:f.b;
            if(f.a.play==f.b.play || !(live.bpm>0)){
                status->setText("Play one track with a known BPM to compare the queue.");
                return;
            }
            int energy=live.practice>=0?tracks.at(live.practice)["energy"].toInt():3;
            for(int i=0;i<set->count();++i){
                auto* item=set->item(i);
                if(item->data(Qt::UserRole).toString()==live.path){
                    energy=item->data(Qt::UserRole+1).toInt();
                    break;
                }
            }
            const int target=std::clamp(energy+energyGoal->currentData().toInt(),1,5);
            double best=1000;
            int pick=-1;
            for(int i=0;i<set->count();++i){
                auto* item=set->item(i);
                const auto path=item->data(Qt::UserRole).toString();
                if(path.isEmpty() || path==live.path)continue;
                const auto [bpm,key]=trackInfo(path);
                if(!(bpm>0))continue;
                const auto cost=dm::transitionCost(live.bpm,bpm,live.key,key,target,item->data(Qt::UserRole+1).toInt());
                if(cost<best && QFileInfo::exists(path)){best=cost;pick=i;}
            }
            if(pick<0){
                status->setText("Add a different song. Load local tracks once to analyse BPM.");
                return;
            }
            set->setCurrentRow(pick);
            queue->scrollTo(queue->currentIndex());
            status->setText(QString("Target energy %1/5 · Selected %2. Check in headphones.")
                    .arg(target).arg(set->currentItem()->text().mid(5)));
        });
        partyNote=label(layout);
        label(layout,"Next changes the selection only. Start playback on the controller or in Mix.");
    }

    void updateParty(const dm::Frame& f) {
        if (set->currentRow()<0 && set->count()) set->setCurrentRow(0);
        auto* item=set->currentItem();
        nextTrack->setEnabled(item && set->currentRow()+1<set->count());
        for(int d=0;d<2;++d) {
            const auto& current=d?f.b:f.a;
            const auto time=dm::remaining(current.duration,current.position,current.rate,current.loop,current.play);
            const QString side=d?"B":"A";
            clocks[d]->setText(side+"   "+time.text+(time.ending?"   !":""));
            const QString style=QString("font-size:22px;font-weight:bold;padding:8px;color:%1;background:#172234")
                    .arg(time.ending?"#ffda82":d?"#ffa579":"#75f1d3");
            if(clocks[d]->styleSheet()!=style) clocks[d]->setStyleSheet(style);
            stage[d]->setEnabled(item && !current.play);
            stage[d]->setText(QString(current.play?"%1 playing":"Load %1").arg(side));
        }
        partyNote->setText(item?adviceFor(item,f):"Add music in Set planner to build your queue.");
    }

    QPair<double,int> trackInfo(const QString& path) const {
        const int id=paths.indexOf(path);
        if(id<0)return metadata.value(path);
        return {tracks.at(id)["bpm"].toDouble(),int(KeyUtils::guessKeyFromText(tracks.at(id)["key"].toString()))};
    }

    QString adviceFor(QListWidgetItem* item,const dm::Frame& f) {
        const auto path=item->data(Qt::UserRole).toString();
        if(path.isEmpty())return "Missing practice file. Check the Practice folder.";
        const bool fromB=f.b.play && (!f.a.play || (path==f.a.path && path!=f.b.path));
        const auto& source=fromB?f.b:f.a;
        const auto& target=fromB?f.a:f.b;
        const auto [bpm,key]=trackInfo(path);
        const auto prefix=QString("From %1   ·   Energy %2/5\n").arg(fromB?"B":"A")
                .arg(item->data(Qt::UserRole+1).toInt());
        if(source.bpm<=0)return "Start the outgoing deck to compare tracks.";
        if(path==source.path)return prefix+"Already on the reference deck. Choose the next track.";
        const auto keys=dm::harmony(source.key,key);
        if(path==target.path && target.bpm>0) {
            const QString live=std::abs(source.bpm-target.bpm)<=.25?
                    "Live tempos match. Check the downbeats by ear.":
                    QString("Live tempo gap %1 BPM. Check the pitch sliders.").arg(std::abs(source.bpm-target.bpm),0,'f',1);
            return prefix+live+(keys.isEmpty()?QString():"\nOriginal keys · "+keys);
        }
        return prefix+dm::transition(source.bpm,bpm)+(keys.isEmpty()?QString():"\nOriginal keys · "+keys);
    }

    void progressTab(QVBoxLayout* layout) {
        auto* summary=label(layout);
        summary->setObjectName("accent");
        auto* weekly=row(layout);
        auto* week=new QLabel;
        weekly->addWidget(week,1);
        weekly->addWidget(new QLabel("Weekly goal"));
        auto* days=new QSpinBox;
        days->setObjectName("weeklyGoal");
        days->setRange(1,7);
        auto saved=query("SELECT days FROM goal WHERE id=1");
        days->setValue(saved.next()?saved.value(0).toInt():3);
        weekly->addWidget(days);
        auto refresh=[this,days,week]{
            const auto today=QDate::currentDate();
            auto q=query("SELECT COUNT(DISTINCT date(completed,'localtime')) FROM progress "
                         "WHERE date(completed,'localtime') BETWEEN ? AND ?",
                         {today.addDays(1-today.dayOfWeek()).toString(Qt::ISODate),today.toString(Qt::ISODate)});
            if(!q.next()) {week->setText("History unavailable");return;}
            const int n=q.value(0).toInt();
            week->setText(QString("Since Monday · %1 %2%3").arg(n).arg(n==1?"day":"days")
                    .arg(n>=days->value()?" · Goal met":""));
        };
        QObject::connect(days,qOverload<int>(&QSpinBox::valueChanged),ui,[this,refresh](int value){
            query("INSERT OR REPLACE INTO goal VALUES(1,?)",{value});
            refresh();
        });
        auto* plan=label(layout);
        plan->setObjectName("sessionReason");
        auto* start=button(layout,"Start suggested exercise",[]{});
        start->setObjectName("sessionStart");
        auto* exercises=new QListWidget;
        exercises->setObjectName("exerciseHistory");
        exercises->setAlternatingRowColors(true);
        layout->addWidget(exercises);
        auto* open=button(layout,"Practise selected",[this,exercises]{
            openExercise(exercises->currentRow());
        });
        open->setObjectName("resumeExercise");
        QObject::connect(exercises,&QListWidget::itemActivated,open,[open]{open->click();});
        QObject::connect(pages,&QTabWidget::currentChanged,ui,[this,exercises,summary,layout,refresh,plan,start](int page){
            if (pages->widget(page)!=layout->parentWidget())return;
            refresh();
            exercises->clear();
            int finished=0, next=-1;
            QVector<bool> completed;
            for(int id=0;id<courses.size();++id) {
                auto q=query("SELECT count(*),date(max(completed),'localtime') FROM progress WHERE id=?",{id});
                if(!q.next()){
                    summary->setText("Practice history unavailable");
                    exercises->clear();
                    start->setEnabled(false);
                    return;
                }
                const int count=q.value(0).toInt();
                completed.append(count>0);
                if(count>0)++finished;
                else if(next<0)next=id;
                const auto c=courses.at(id);
                const QString detail=count?QString("%1 completed   ·   Last %2").arg(count).arg(q.value(1).toString()):
                        next==id?"Try next":"Not started";
                exercises->addItem(QString("%1   /   %2\n%3").arg(c["stage"].toString(),
                        c["name"].toString(),detail));
            }
            summary->setText(QString("%1 of %2 exercises completed").arg(finished).arg(courses.size()));
            auto recent=query("SELECT drill,count(*) FROM recent WHERE drill IN (4,7) GROUP BY drill");
            int drift=0,offset=0;
            while(recent.next()){
                if(recent.value(0).toInt()==4)drift=recent.value(1).toInt();
                if(recent.value(0).toInt()==7)offset=recent.value(1).toInt();
            }
            const auto suggestion=dm::sessionPlan(completed,drift,offset);
            const int selected=suggestion.exercise;
            start->setEnabled(selected>=0 && selected<courses.size());
            start->setText(start->isEnabled()?QString("Start · %1").arg(courses.at(selected)["name"].toString()):QString("No exercise available"));
            plan->setText(suggestion.reason);
            QObject::disconnect(start,nullptr,ui,nullptr);
            QObject::connect(start,&QPushButton::clicked,ui,[this,selected]{openExercise(selected);});
            exercises->setCurrentRow(next<0?0:next);
        });
    }

    void planner(QVBoxLayout* layout) {
        auto* library=new QComboBox;
        for (QJsonValue t:tracks)
            library->addItem(QString("%1  ·  %2    %3 BPM    %4").arg(t["name"].toString(),t["genre"].toString())
                .arg(t["bpm"].toInt()).arg(t["key"].toString()));
        layout->addWidget(library);
        auto* bar=row(layout);
        button(bar,"Add track",[this,library]{add(paths.at(library->currentIndex()),tracks.at(library->currentIndex())["energy"].toInt());});
        button(bar,"My files",[this]{
            for (auto file:QFileDialog::getOpenFileNames(ui,"Add music",{},"Music (*.mp3 *.flac *.wav *.ogg *.aif *.aiff *.m4a)"))
                add(file,3);
        });
        button(bar,"Use A",[this]{
            auto player=core->getPlayerManager()->getPlayer(group(0));
            if (player && player->getLoadedTrack()) add(player->getLoadedTrack()->getLocation(),3);
        });
        label(layout,"Drag to order • Double-click to set energy (1–5)");
        set->setDragDropMode(QAbstractItemView::InternalMove);
        layout->addWidget(set);
        auto* actions=row(layout);
        for(int d=0;d<2;d++) button(actions,d?"Load B":"Load A",[this,d]{
            if(set->currentItem()) load(set->currentItem()->data(Qt::UserRole).toString(),d);
        });
        auto* repairs=row(layout);
        auto* replace=button(repairs,"Relink selected file",[this]{
            auto* item=set->currentItem();
            if(!item){status->setText("Select a track in the set first.");return;}
            const auto file=QFileDialog::getOpenFileName(ui,"Relink music",{},
                    "Music (*.mp3 *.flac *.wav *.ogg *.aif *.aiff *.m4a)");
            if(file.isEmpty())return;
            const auto old=item->data(Qt::UserRole).toString();
            const int energy=item->data(Qt::UserRole+1).toInt();
            const auto setPath=[this,item,energy](const QString& path){
                item->setData(Qt::UserRole,path);
                rate(item,energy);
            };
            if(!dm::relinkFile(old,file,setPath,[this]{return saveSet();})){
                status->setText("Could not relink the file. The original entry is unchanged.");
                return;
            }
            status->setText("Set entry updated. Load the file and check its analysed grid and beat-one marker.");
        });
        replace->setObjectName("relinkTrack");
        button(repairs,"Find missing in folder",[this]{
            const auto folder=QFileDialog::getExistingDirectory(ui,"Find missing tracks in folder");
            if(folder.isEmpty())return;
            QStringList paths;
            for(int i=0;i<set->count();++i)paths.append(set->item(i)->data(Qt::UserRole).toString());
            const auto matches=dm::matchMissing(paths,QDir(folder));
            if(matches.isEmpty()){status->setText("No unambiguous filename matches in that folder.");return;}
            QStringList preview;
            for(const auto& match:matches)
                preview.append(QFileInfo(paths.at(match.row)).fileName()+" → "+match.path);
            const auto result=QMessageBox::question(ui,"Relink missing tracks",
                    QString("Match by filename only. Check that these are the correct files:\n\n%1\n\nRelink %2 entries?")
                    .arg(preview.join("\n")).arg(matches.size()),QMessageBox::Yes|QMessageBox::Cancel,QMessageBox::Cancel);
            if(result!=QMessageBox::Yes)return;
            for(const auto& match:matches){
                auto* item=set->item(match.row);
                item->setData(Qt::UserRole,match.path);
                rate(item,item->data(Qt::UserRole+1).toInt());
            }
            if(!saveSet()){
                for(const auto& match:matches){
                    auto* item=set->item(match.row);
                    item->setData(Qt::UserRole,paths.at(match.row));
                    rate(item,item->data(Qt::UserRole+1).toInt());
                }
                status->setText("Could not save the set. Original entries restored.");
                return;
            }
            status->setText(QString("Relinked %1 entries. Load each track and check its grid.").arg(matches.size()));
        });
        button(actions,"Remove",[this]{delete set->takeItem(set->currentRow());saveSet();});
        plannerNote=label(layout);
        QObject::connect(set,&QListWidget::itemDoubleClicked,ui,[this](QListWidgetItem* item){
            bool ok=false;
            int e=QInputDialog::getInt(ui,"Set energy","1 warm-up   →   5 peak",item->data(Qt::UserRole+1).toInt(),1,5,1,&ok);
            if (ok) {rate(item,e);saveSet();}
        });
        QObject::connect(set->model(),&QAbstractItemModel::rowsMoved,ui,[this]{saveSet();});
        auto q=query("SELECT path, energy FROM playlist ORDER BY rowid");
        while(q.next()) add(q.value(0).toString(),q.value(1).toInt(),false);
    }
    void rate(QListWidgetItem* item,int e) {
        item->setData(Qt::UserRole+1,e);
        const QFileInfo file(item->data(Qt::UserRole).toString());
        item->setText(QString::number(e)+"    "+file.completeBaseName()+(file.isFile()?"":"  ·  Missing"));
    }
    void add(QString path,int e,bool save=true) {
        auto* item=new QListWidgetItem(set);
        item->setData(Qt::UserRole,path);
        rate(item,e);
        if (save) saveSet();
    }
    bool saveSet() {
        if(!db.transaction()) return false;
        bool ok=query("DELETE FROM playlist").isActive();
        for(int i=0;i<set->count() && ok;++i) {
            auto item=set->item(i);
            ok=query("INSERT INTO playlist VALUES(?,?)",{item->data(Qt::UserRole),item->data(Qt::UserRole+1)}).isActive();
        }
        if (!ok || !db.commit()) {db.rollback();return false;}
        return true;
    }

    Studio(Mentor* window,std::shared_ptr<mixxx::CoreServices> services):ui(window),core(services) {
        courses.append(QJsonDocument::fromJson(R"({
            "name":"Mix your own pair","stage":"4 · Your library","drill":true,"steps":[
                ["ownGrid","Load two different local tracks in Set planner. Pause both and mark beat one on each.","Choose steady tempos within 8%. Seek to the start of a phrase in Mix. Mark 1 uses the nearest analyzed beat."],
                ["ownCue","Turn off Sync and loops. Press Go to 1 on each deck, then move the crossfader left.","Keep both decks paused. The phrase bars show the selected starting beats."],
                ["ownTempo","Play A. Match the two speeds with B’s tempo slider.","Use the DDJ-SB or Mix. Bring B within 0.25 BPM of A, then return with F9."],
                ["ownLaunch","Start B on the next eight-bar boundary on A.","Press Play on B as A returns to bar one. If you miss, pause B and use Go to 1."],
                ["ownHold","Centre the fader. Keep the kicks aligned for four seconds.","Use the jog rim for small corrections. If the gap keeps changing, match the tempos again."],
                ["ownFinish","Fade fully right to finish on B.","Listen for competing basslines. Reduce A’s LOW as you bring B in."],
                ["check","Did the handover sound clean? Confirm after listening.","Check the grids and your downbeat markers if the timing feedback disagrees with your ears."]
            ]})").object());
        courses.append(QJsonDocument::fromJson(R"({
            "name":"Make space for the lead","stage":"5 · EQ and effects","drill":true,"steps":[
                ["left","Load the practice pair, centre both EQs and move the crossfader left.","Keep the volume low. Use Mix or the controller for MID and filter."],
                ["playA","Start A and listen for its lead melody.","Count a phrase and choose a clean entry point for B."],
                ["syncB","Enable Sync on B, then cue it on beat one.","Use headphones to preview B before the audience hears it."],
                ["playB","Start B and blend towards centre.","Listen for two melodies competing. Avoid boosting both channels."],
                ["middle","Centre the crossfader and listen to the overlap.","Keep B's LOW down if the basslines compete."],
                ["check","In Mix, lower A's MID gradually. Can you hear B's lead more clearly?","Turn A's MID toward the left, then compare with its neutral position. Confirm after listening."],
                ["lowA","Cut A's LOW before bringing in B's bass.","Use the LOW knob on A, or the Guide button."],
                ["check","Restore B's LOW and listen for a clean bass handover.","Use Mix or your controller. Confirm once the bass sounds balanced."],
                ["right","Fade fully to B, then return A's EQ to neutral.","Prepare A for the next song."]
            ]})").object());
        courses.append(QJsonDocument::fromJson(R"({
            "name":"Filter and echo control","stage":"5 · EQ and effects","drill":true,"steps":[
                ["left","Load the practice pair and move the crossfader left.","Set a low volume before trying effects."],
                ["playA","Start A and listen to its original sound.","In Mix, locate A's quick filter and effect controls."],
                ["loop","Engage a four-beat loop on A.","Use Auto Loop on the controller or Mix."],
                ["check","Sweep A's filter gently left and back to centre.","Listen for the high frequencies fading and returning. Confirm after returning to centre."],
                ["check","Try a short echo at low wet level, then turn it off.","Effects routing and controls depend on your Mixxx setup. Leave the output below clipping."],
                ["check","Exit the loop on beat one and listen to the release.","Replay a recording and decide whether the effect helped the transition."]
            ]})").object());
        courses.append(QJsonDocument::fromJson(R"({
            "name":"Double-time handoff","stage":"6 · Open format","drill":true,"pair":[3,5],"steps":[
                ["openHalfPair","Pause both decks, press Load pair and move the crossfader left.","Night Bus plays at 85 BPM and Slipstream at 170 BPM. Leave Sync and loops off."],
                ["openHalfStart","Play Night Bus on A. Count two fast beats per kick.","Keep both tempos at their original speeds."],
                ["openHalfLaunch","Start Slipstream on B as A reaches the next eight-bar boundary.","Wait for the end of bar eight, then press Play on B. If you miss, pause B and press Cue."],
                ["openHalfBlend","Move the crossfader to centre and listen for the shared pulse.","Two fast beats should fit one slow beat. Adjust by ear if the drums drift."],
                ["openHalfFinish","Fade fully to B.","Listen for the change in energy."],
                ["check","Did the shared pulse sound steady? Confirm after listening.","The coach checks the launch, not the sound quality."]
            ]})").object());
        courses.append(QJsonDocument::fromJson(R"({
            "name":"Pop to electronic cut","stage":"6 · Open format","drill":true,"pair":[2,4],"steps":[
                ["openCutPair","Pause both decks, press Load pair and move the crossfader left.","Soft Focus is 104 BPM. Voltage is 128 BPM. Keep Sync and loops off."],
                ["openCutStart","Play Soft Focus on A and listen for the phrase ending.","Cue Voltage to its beginning on B."],
                ["openCutCut","Start B at the next eight-bar boundary and move the crossfader fully right within one incoming beat.","Keep the fader left until B starts. If you miss, pause B and press Cue before retrying."],
                ["check","Did B replace A cleanly on the downbeat? Confirm after listening.","Record another attempt and compare it. A cut can work without overlapping the two tempos."]
            ]})").object());
        courses.append(QJsonDocument::fromJson(R"({
            "name":"Recover a late phrase","stage":"7 · Playing a set","drill":true,"steps":[
                ["left","Pause both decks, load the practice pair and move the crossfader left.","Keep A audible and B ready in headphones."],
                ["playA","Start A. Count an eight-bar phrase.","Listen for the fill before the next phrase."],
                ["pflB","Enable headphone cue on B and find its first beat.","Preview B without bringing it into the audience mix."],
                ["check","Imagine you missed the phrase. Keep A playing and cue B again.","Wait for the next phrase rather than rushing. Confirm when B is ready."],
                ["phrase","Start B on A’s next eight-bar boundary.","If you miss the boundary, pause B and cue it again."],
                ["middle","Blend to centre and listen for the kicks.","Nudge gently or fade back to A if the beats separate."],
                ["right","Finish on B when the transition feels steady.","Listen back to the recovery if you recorded it."],
                ["check","Did the recovery preserve the flow? Confirm after listening.","Try again without looking at the phrase display."]
            ]})").object());
        clock.start();
        ui->setWindowTitle("DeckMentor   /   Pioneer DDJ-SB");
        ui->resize(480,660);
        ui->setStyleSheet(R"(
            QWidget{background:#101723;color:#e5efff;font-size:14px}
            QTabWidget::pane{border:0}
            QPushButton,QComboBox,QTabBar::tab{background:#22304a;padding:8px;border:1px solid #354561;border-radius:6px}
            QProgressBar{background:#192637;border:1px solid #425372;padding:3px;font-size:12px}
            QProgressBar::chunk{background:#21635f}
            QPushButton[engaged="true"]{background:#195b56;border:1px solid #75f1d3;color:#efffff}
            QPushButton:disabled{color:#8894ab;background:#172234}
            QPushButton:hover,QComboBox:hover,QTabBar::tab:selected{background:#334767;color:#80ffdd}
            QPushButton:focus{border:1px solid #72e7c6}
            QListView{background:#172234;alternate-background-color:#202c40;border:none}
            QListView::item{padding:7px}
            QListView::item:selected{background:#304968;color:white}
            QLabel#accent{color:#75f1d3;font-weight:bold}
            QLabel#copy{font-size:18px;padding:6px 0}
            QSlider::groove:horizontal{height:5px;background:#415477}
            QSlider::handle:horizontal{background:#81e7d3;width:18px;margin:-8px 0;border-radius:3px}
        )");
        auto* main=new QVBoxLayout(ui);
        auto* nav=row(main);
        label(main,"DECKMENTOR     /     DDJ-SB")->setObjectName("accent");
        button(nav,"Learn",[this]{choose(false);pages->setCurrentIndex(0);});
        button(nav,"Practice",[this]{choose(true);pages->setCurrentIndex(0);});
        button(nav,"Mix   F9",[this]{ui->hide();});
        button(nav,"Setup",[this]{
            QMetaObject::invokeMethod(ui->parentWidget(),"slotOptionsPreferences",Qt::QueuedConnection);
        });
        button(nav,"Review",[this]{pages->setCurrentIndex(2);review();});
        device=label(main,"Checking controllers…");
        readout=label(main);
        main->addWidget(pages);
        status=label(main,"F9 opens the coach from Mix. Pause decks before loading.");
        db.setDatabaseName(dir.filePath("mentor.sqlite"));
        if (!db.open()) status->setText(db.lastError().text());
        query("CREATE TABLE IF NOT EXISTS downbeats(path TEXT PRIMARY KEY, seconds REAL)");
        query("CREATE TABLE IF NOT EXISTS recent(drill INTEGER)");
        query("CREATE TABLE IF NOT EXISTS timing(note TEXT, drill INTEGER)");
        query("CREATE TABLE IF NOT EXISTS attempts(stamp TEXT, score INTEGER, drift INTEGER, offset INTEGER, sync INTEGER, personal INTEGER, recording TEXT, ms INTEGER)");
        query("CREATE TABLE IF NOT EXISTS goal(id INTEGER PRIMARY KEY, days INTEGER)");
        query("CREATE TABLE IF NOT EXISTS progress(id INTEGER, completed TEXT)");
        query("CREATE TABLE IF NOT EXISTS events(stamp TEXT, note TEXT, ms INTEGER, recording TEXT)");
        query("CREATE TABLE IF NOT EXISTS playlist(path TEXT, energy INTEGER)");
        dir.mkpath("Practice");
        for(int i=0;i<tracks.size();++i) {
            QString path=dir.filePath("Practice/"+tracks.at(i)["name"].toString()+".wav");
            QFile original(QString(":/studio/%1.wav").arg(i));
            if (!QFileInfo::exists(path)) original.copy(path);
            QFile disk(path);
            bool verified=disk.open(QIODevice::ReadOnly) && original.open(QIODevice::ReadOnly)
                    && disk.size()==original.size() && disk.readAll()==original.readAll();
            paths<< (verified?path:QString());
            if (!verified) status->setText("Practice track missing or modified · "+path);
        }
        auto tab=[this](QString name){
            auto* w=new QWidget;
            pages->addTab(w,name);
            return new QVBoxLayout(w);
        };
        auto* learn=tab("Guide");
        auto* options=row(learn);
        options->addWidget(course,1);
        help->addItems({"Full guide","Hints","Ear training","Off"});
        options->addWidget(help);
        auto* line=row(learn);
        button(line,"Load pair",[this]{
            if (value(group(0),"play")||value(group(1),"play")) {status->setText("Pause both decks first.");return;}
            const auto pair=courses.at(index())["pair"].toArray();
            const int a=pair.size()==2?pair.at(0).toInt():0;
            const int b=pair.size()==2?pair.at(1).toInt():1;
            if(a<0 || b<0 || a>=paths.size() || b>=paths.size() || paths.at(a).isEmpty() ||
                    paths.at(b).isEmpty()){status->setText("Practice files unavailable.");return;}
            load(paths.at(a),0);load(paths.at(b),1);
        });
        button(line,"Retry",[this]{reset();});
        button(line,"Record / stop",[this]{
            auto recorder=core->getRecordingManager();
            if(recorder->isRecordingActive()) recorder->stopRecording();
            else recorder->startRecording();
        });
        position=label(learn);
        position->setObjectName("accent");
        instruction=label(learn);
        instruction->setObjectName("copy");
        controller(learn);
        hint=label(learn);
        auto* buttons=row(learn);
        tip=button(buttons,"Hint",[this]{hint->setVisible(!hint->isVisible());});
        confirm=button(buttons,"Checked",[this]{advance();});
        learn->addStretch();
        planner(tab("Set planner"));
        auto* history=tab("Timeline");
        lastTiming=label(history);
        lastTiming->setObjectName("accent");
        suggested=button(history,"Practise",[this]{
            openExercise(suggestedId);
        });
        button(history,"Compare recent transitions",[this]{compareAttempts();});
        label(history,"Latest events • Choose a recording marker to revisit it.");
        timeline->setAlternatingRowColors(true);
        timeline->setWordWrap(true);
        history->addWidget(timeline);
        button(history,"Cue replay on A",[this]{replay();});
        party(tab("Party"));
        progressTab(tab("Progress"));
        auto* test=tab("USB");
        label(test,"Original DDJ-SB   /   Input check")->setObjectName("accent");
        label(test,"Enable the mapping in Setup first. Release buttons, stop playback and lower the volume. Use one controller.");
        test->addWidget(isolate);
        checked->setRange(0,13);
        test->addWidget(checked);
        checkPrompt=label(test,"Enable isolation to start.");
        checkPrompt->setObjectName("copy");
        checkRange=label(test);
        auto* restartCheck=button(test,"Restart check",[]{dm::sbCheck.enable(true);});
        restartCheck->setEnabled(false);
        label(test,"Only original DDJ-SB MIDI messages are blocked during the check. Hardware volume controls can still affect audio. Restore positions before leaving this tab or hiding the Guide.");
        test->addStretch();
        QObject::connect(isolate,&QCheckBox::toggled,ui,[this,restartCheck](bool enabled){
            if(enabled && (value(group(0),"play") || value(group(1),"play") || prev.recording)){
                isolate->setChecked(false);
                checkPrompt->setText("Stop recording and pause both decks first.");
                return;
            }
            dm::sbCheck.enable(enabled);
            restartCheck->setEnabled(enabled);
            checked->setValue(0);
            checkRange->clear();
            checkPrompt->setText(enabled?"Waiting for input…":"Enable isolation to start.");
        });
        QObject::connect(pages,&QTabWidget::currentChanged,ui,[this](int){isolate->setChecked(false);});
        QObject::connect(pages,&QTabWidget::currentChanged,ui,[this](int i){
            if(i==2)review();
            if(i==1 || i==3)for(int row=0;row<set->count();++row){
                auto* item=set->item(row);
                rate(item,item->data(Qt::UserRole+1).toInt());
            }
        });
        QObject::connect(course,&QComboBox::currentIndexChanged,ui,[this]{reset();});
        QObject::connect(help,&QComboBox::currentIndexChanged,ui,[this](int i){
            if(i==3) {ui->hide();help->setCurrentIndex(0);}
            paintStep();
        });
        choose(false);
        auto* timer=new QTimer(ui);
        QObject::connect(timer,&QTimer::timeout,ui,[this]{tick();});
        timer->start(60);
    }
};

Mentor::Mentor(QWidget* parent, std::shared_ptr<mixxx::CoreServices> core)
    :QDialog(parent,Qt::Tool),studio(std::make_unique<Studio>(this,core)) {
    auto* toggle=new QShortcut(QKeySequence(Qt::Key_F9),parent);
    toggle->setContext(Qt::ApplicationShortcut);
    connect(toggle,&QShortcut::activated,this,[this]{if(isVisible())hide();else openStudio();});
}
void Mentor::openStudio(){show();raise();}
void Mentor::hideEvent(QHideEvent* event){
    if(studio)studio->isolate->setChecked(false);
    QDialog::hideEvent(event);
}
Mentor::~Mentor(){dm::sbCheck.enable(false);}
