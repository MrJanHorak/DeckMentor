// Link this test object only into a dedicated smoke-test executable.
// Set DM_SMOKE_DIR to a fresh writable folder, use QT_QPA_PLATFORM=offscreen and --safe-mode.
#include <QtWidgets>
#include "../src/sbcheck.h"
#include "control/controlproxy.h"

// Exercise Mixxx analysis on local paths, outside the verified practice library.
static void checkLocalGrids(QWidget* w,QTabWidget* tabs,QListWidget* exercises) {
    exercises->setCurrentRow(12);
    w->findChild<QPushButton*>("resumeExercise")->click();
    for(auto* b:tabs->currentWidget()->findChildren<QPushButton*>())
        if(b->text().contains("▶"))b->click();
    QTimer::singleShot(400,w,[w,tabs]{
        tabs->setCurrentIndex(1);
        auto* planner=tabs->currentWidget();
        auto* list=planner->findChild<QListWidget*>();
        for(int d=0;d<2;++d) {
            auto* item=list->item(d);
            const QString file=QDir(qEnvironmentVariable("DM_SMOKE_DIR",QDir::tempPath())).filePath(QString("Local%1.wav").arg(d));
            if(!QFile::copy(list->item(0)->data(Qt::UserRole).toString(),file))qFatal("Could not copy test audio");
            item->setData(Qt::UserRole,file);
            list->setCurrentRow(d);
            for(auto* b:planner->findChildren<QPushButton*>())
                if(b->text()==(d?"Load B":"Load A"))b->click();
        }
        list->setCurrentRow(0);
        tabs->setCurrentIndex(0);
        auto* timer=new QTimer(w);
        QObject::connect(timer,&QTimer::timeout,w,[timer,tabs,w,edited=false]() mutable {
            const auto buttons=tabs->currentWidget()->findChildren<QPushButton*>();
            int ready=0;
            for(auto* b:buttons)if(b->text()=="Go to 1" && b->isEnabled())++ready;
            if(ready==1){
                for(auto* l:w->findChildren<QLabel*>()){
                    if(!l->text().startsWith("STEP  4 / 7"))continue;
                    tabs->setCurrentIndex(3);
                    auto* queue=tabs->currentWidget()->findChild<QListView*>();
                    for(auto* b:tabs->currentWidget()->findChildren<QPushButton*>())
                        if(b->text()=="Suggest track")b->click();
                    if(queue->currentIndex().row()!=1)qFatal("Wrong recommendation");
                    qInfo()<<"DeckMentor local grid checks passed";
                    timer->stop();
                    tabs->setCurrentIndex(4);
                    auto* history=w->findChild<QListWidget*>("exerciseHistory");
                    history->setCurrentRow(15);
                    w->findChild<QPushButton*>("resumeExercise")->click();
                    auto* guide=tabs->currentWidget();
                    for(auto* b:guide->findChildren<QPushButton*>())
                        if(b->text().contains("▶") && b->property("engaged").toBool())b->click();
                    QTimer::singleShot(400,w,[w,tabs]{
                        for(auto* b:tabs->currentWidget()->findChildren<QPushButton*>())
                            if(b->text()=="Load pair")b->click();
                        auto* wait=new QTimer(w);
                        QObject::connect(wait,&QTimer::timeout,w,[wait,w,tabs]{
                            for(auto* l:w->findChildren<QLabel*>()){
                                if(!l->text().contains("Night Bus") || !l->text().contains("Slipstream"))continue;
                                auto* course=tabs->currentWidget()->findChild<QComboBox*>();
                                if(!course || course->currentText()!="Double-time handoff")continue;
                                w->grab().save("native-open-format.png");
                                qInfo()<<"DeckMentor open-format pair loaded";
                                wait->stop();
                                QCoreApplication::exit(0);
                                return;
                            }
                        });
                        wait->start(200);
                    });
                    return;
                }
            }else if(ready==2){
                for(auto* l:w->findChildren<QLabel*>()){
                    if(!l->text().startsWith("STEP  2 / 7"))continue;
                    if(!edited){
                        edited=true;
                        timer->stop();
                        QTimer::singleShot(150,w,[]{
                            auto* dialog=qobject_cast<QDialog*>(QApplication::activeModalWidget());
                            if(!dialog || !dialog->windowTitle().startsWith("Adjust beat grid"))qFatal("Grid editor missing");
                            for(auto* b:dialog->findChildren<QPushButton*>())if(b->text()=="Earlier")b->click();
                            bool changed=false;
                            for(auto* label:dialog->findChildren<QLabel*>())
                                changed |= label->text().startsWith("Grid updated");
                            if(!changed)qFatal("Grid adjustment failed");
                            dialog->grab().save("native-grid-editor.png");
                            for(auto* b:dialog->findChildren<QPushButton*>())if(b->text()=="Undo last grid adjustment")b->click();
                            bool undone=false;
                            for(auto* label:dialog->findChildren<QLabel*>())
                                undone |= label->text().startsWith("Grid updated");
                            if(!undone)qFatal("Grid undo failed");
                            dialog->accept();
                        });
                        for(auto* b:buttons)if(b->text()=="Edit A grid")b->click();
                        timer->start();
                        return;
                    }
                    bool checked=false;
                    for(auto* b:buttons){
                        if(b->text()=="Check +8" && b->isEnabled()){
                            b->click();
                            for(auto* note:w->findChildren<QLabel*>())
                                checked |= note->text().startsWith("Eight bars from beat one");
                            break;
                        }
                    }
                    if(!checked)qFatal("Eight-bar grid check failed");
                    for(auto* b:buttons)if(b->text()=="Go to 1")b->click();
                    for(auto* b:buttons)
                        if(b->text()=="Sync" && b->property("engaged").toBool())b->click();
                    w->findChild<QSlider*>()->setValue(-100);
                    return;
                }
                for(auto* l:w->findChildren<QLabel*>()){
                    if(l->text().startsWith("STEP  3 / 7")){
                        ControlProxy tempo("[Channel2]","rate");
                        tempo.set(0);
                        w->grab().save("native-local.png");
                        for(auto* b:buttons)if(b->text().contains("▶")){b->click();break;}
                        return;
                    }
                }
            }else if(!ready){
                int analyzed=0;
                for(auto* b:buttons)if(b->text()=="Mark 1" && b->isEnabled())++analyzed;
                if(analyzed==2)for(auto* b:buttons)if(b->text()=="Mark 1")b->click();
            }
        });
        timer->start(200);
    });
}

static void startupCheck() {
    if (qEnvironmentVariable("QT_QPA_PLATFORM")!="offscreen") return;
    auto* timer=new QTimer(qApp);
    QObject::connect(timer,&QTimer::timeout,qApp,[timer,loaded=false,ready=false]() mutable {
        if (auto* file=qobject_cast<QFileDialog*>(QApplication::activeModalWidget())) {
            file->reject();
            return;
        }
        if (auto* msg=qobject_cast<QMessageBox*>(QApplication::activeModalWidget())) {
            if(msg->windowTitle().contains("hide the menu bar")) {msg->defaultButton()->click(); return;}
            for(auto* button:msg->buttons()) {
                if(button->text().remove('&')=="Continue") {
                    button->click();
                    return;
                }
            }
            qInfo()<<"Waiting for"<<msg->windowTitle()<<msg->text();
            return;
        }
        for(QWidget* w:QApplication::topLevelWidgets()){
            if(!w->isVisible()||!w->windowTitle().startsWith("DeckMentor   /")) continue;
            static bool tested=false;
            if(!tested){
                tested=true;
                auto* tabs=w->findChild<QTabWidget*>();
                tabs->setCurrentIndex(5);
                auto* check=tabs->currentWidget()->findChild<QCheckBox*>();
                if(!check)qFatal("USB test mode missing");
                check->click();
                if(!dm::sbCheck.intercept("Pioneer DDJ-SB",182,31,53))qFatal("Input not isolated");
                QTimer::singleShot(130,w,[tabs,w]{
                    w->grab().save("native-usb.png");
                    tabs->setCurrentIndex(0);
                    if(dm::sbCheck.intercept("Pioneer DDJ-SB",182,31,53))qFatal("Input still isolated");
                });
                return;
            }
            if(!loaded){
                for(auto* b:w->findChildren<QPushButton*>()){
                    if(b->text()=="Load pair"){
                        loaded=true;
                        b->click();
                        return;
                    }
                }
            }
            for(auto* l:w->findChildren<QLabel*>()){
                if(l->text().contains("Glass Arcade")&&l->text().contains("Velvet Line")){
                    if (!ready) {
                        qInfo()<<"DeckMentor pair loaded successfully"<<l->text();
                        for(auto* box:w->findChildren<QComboBox*>()){
                            int index=box->findText("First smooth blend");
                            if (index>=0) {
                                box->setCurrentIndex(index);
                                ready=true;
                                return;
                            }
                        }
                    }
                    for(auto* note:w->findChildren<QLabel*>()){
                        auto text=note->text();
                        if(text=="SESSION COMPLETE") {
                            qInfo()<<"DeckMentor transition complete";
                            auto* tabs=w->findChild<QTabWidget*>();
                            if(!tabs || tabs->count()<4)qFatal("Party tab missing");
                            for(auto* b:tabs->currentWidget()->findChildren<QPushButton*>())
                                if(b->text()=="Next lesson")b->click();
                            if(tabs->currentWidget()->findChild<QComboBox*>()->currentData().toInt()!=4)
                                qFatal("Curriculum did not advance into practice");
                            tabs->setCurrentIndex(2);
                            bool scored=false;
                            for(auto* l:tabs->currentWidget()->findChildren<QLabel*>())
                                if(l->text().contains("% in time"))scored=true;
                            if(!scored)qFatal("Practice timing score missing");
                            w->grab().save("native-score.png");
                            timer->stop();
                            QTimer::singleShot(150,w,[]{
                                auto* dialog=qobject_cast<QDialog*>(QApplication::activeModalWidget());
                                auto* attempts=dialog?dialog->findChild<QListWidget*>("attemptList"):nullptr;
                                if(!attempts || attempts->count()!=1 || !attempts->item(0)->text().contains("% in time"))
                                    qFatal("Recent transition comparison missing");
                                for(auto* b:dialog->findChildren<QPushButton*>())
                                    if(b->text()=="Cue selected recording on A")b->click();
                                auto* feedback=dialog->findChild<QLabel*>("attemptFeedback");
                                if(!feedback || !feedback->text().startsWith("Recording unavailable"))
                                    qFatal("Missing replay guidance");
                                dialog->grab().save("native-attempts.png");
                                dialog->accept();
                            });
                            for(auto* b:tabs->currentWidget()->findChildren<QPushButton*>())
                                if(b->text()=="Compare recent transitions")b->click();
                            timer->start();
                            for(auto* b:tabs->currentWidget()->findChildren<QPushButton*>())
                                if(b->text().startsWith("Practise ·"))b->click();
                            if(tabs->currentIndex()!=0)qFatal("Suggested exercise did not open");
                            tabs->setCurrentIndex(1);
                            auto* library=tabs->currentWidget()->findChild<QComboBox*>();
                            for(auto* b:tabs->currentWidget()->findChildren<QPushButton*>()){
                                if(b->text()=="Add track"){
                                    library->setCurrentIndex(0);
                                    b->click();
                                    library->setCurrentIndex(1);
                                    b->click();
                                }
                            }
                            tabs->setCurrentIndex(3);
                            timer->stop();
                            QTimer::singleShot(500,w,[tabs,w]{
                                auto* party=tabs->currentWidget();
                                auto* queue=party->findChild<QListView*>();
                                if(!queue || queue->model()->rowCount()!=2)qFatal("Party queue missing");
                                int guarded=0;
                                for(auto* b:party->findChildren<QPushButton*>()){
                                    if(b->text().endsWith(" playing") && !b->isEnabled())++guarded;
                                    if(b->text().startsWith("Next"))b->click();
                                }
                                if(guarded!=2 || queue->currentIndex().row()!=1)qFatal("Party controls failed");
                                QTimer::singleShot(300,w,[tabs,w]{
                                    bool advice=false;
                                    for(auto* l:tabs->currentWidget()->findChildren<QLabel*>())
                                        if(l->text().contains("Neighbouring keys") && l->text().contains("Live tempos match"))advice=true;
                                    if(!advice)qFatal("Party transition advice missing");
                                    w->grab().save("native-party.png");
                                    qInfo()<<"DeckMentor party checks passed";
                                    tabs->setCurrentIndex(4);
                                    auto* exercises=w->findChild<QListWidget*>("exerciseHistory");
                                    auto* goal=w->findChild<QSpinBox*>("weeklyGoal");
                                    if(!goal || goal->value()!=3) qFatal("Missing weekly goal");
                                    goal->setValue(1);
                                    bool met=false;
                                    for(auto* label:tabs->currentWidget()->findChildren<QLabel*>())
                                        met |= label->text().contains("1 day · Goal met");
                                    if(!met) qFatal("Weekly goal failed");
                                    if(!exercises || exercises->count()!=18 ||
                                            !exercises->item(12)->text().contains("Mix your own pair") ||
                                            !exercises->item(3)->text().contains("1 completed"))
                                        qFatal("Completion was not recorded");
                                    auto* suggestion=w->findChild<QPushButton*>("sessionStart");
                                    if(!suggestion || !suggestion->text().contains("Sound check"))
                                        qFatal("Missing first unfinished recommendation");
                                    suggestion->click();
                                    if(tabs->currentIndex()!=0 || tabs->currentWidget()->findChild<QComboBox*>()->currentData().toInt()!=0)
                                        qFatal("Suggested lesson did not open");
                                    tabs->setCurrentIndex(4);
                                    w->grab().save("native-progress.png");
                                    exercises->setCurrentRow(4);
                                    w->findChild<QPushButton*>("resumeExercise")->click();
                                    if(tabs->currentIndex()!=0 || tabs->currentWidget()->findChild<QComboBox*>()->currentData().toInt()!=4)
                                        qFatal("Could not reopen drill");
                                    checkLocalGrids(w,tabs,exercises);
                                });
                            });
                            return;
                        }
                        if(!text.startsWith("STEP  "))continue;
                        auto buttons=w->findChildren<QPushButton*>();
                        auto click=[&](QString pattern,int deck) {
                            for(auto* b:buttons)if(b->text().contains(pattern)&&deck--==0){b->click();break;}
                        };
                        auto* fader=w->findChild<QSlider*>();
                        int step=text.mid(6,1).toInt();
                        static int previous=0;
                        if(step==previous)return;
                        previous=step;
                        qInfo()<<"Testing step"<<step;
                        switch(step){
                        case 1:w->grab().save("native-preview.png"); fader->setValue(-100);break;
                        case 2:click("▶",0);break;
                        case 3:click("LOW",1);break;
                        case 4:click("Sync",1);break;
                        case 5:click("▶",1);break;
                        case 6:fader->setValue(0);break;
                        case 7:click("LOW",0);break;
                        case 8:click("12:00",1);break;
                        case 9:{
                            int playing=0;
                            for(auto* b:buttons)
                                if(b->text().contains("▶") && b->property("engaged").toBool())++playing;
                            if(playing!=2)qFatal("Deck lights missing");
                            auto bars=w->findChild<QTabWidget*>()->currentWidget()->findChildren<QProgressBar*>();
                            if(bars.size()!=2 || !bars.first()->format().contains("Bar"))qFatal("Phrase display missing");
                            w->grab().save("native-live.png");
                            }
                            QTimer::singleShot(2300,fader,[fader]{fader->setValue(100);});break;
                        }
                        return;
                    }
                }
            }
        }
    });
    timer->start(200);
}
Q_COREAPP_STARTUP_FUNCTION(startupCheck)
