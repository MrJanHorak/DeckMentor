#include "../src/coach.h"
#include "../src/party.h"
#include "../src/timing.h"
#include "../src/phrases.h"
#include "../src/sbcheck.h"
#include "../src/session.h"
#include "../src/relink.h"
#include <QTemporaryFile>
#include <QTemporaryDir>
#include <QFile>
#include <cassert>
#include <iostream>
int main(){
    {
        QTemporaryFile target;
        assert(target.open());
        QString path="original.wav";
        int saved=0, energy=4;
        const auto set=[&](const QString& p){path=p;};
        assert(!dm::relinkFile(path,"",set,[&]{++saved;return true;}));
        assert(path=="original.wav" && saved==0);
        assert(!dm::relinkFile(path,target.fileName(),set,[&]{++saved;return false;}));
        assert(path=="original.wav" && saved==1 && energy==4);
        assert(dm::relinkFile(path,target.fileName(),set,[&]{++saved;return true;}));
        assert(path==target.fileName() && saved==2 && energy==4);
    }
    {
        QTemporaryDir root;
        assert(root.isValid());
        QDir dir(root.path());
        assert(dir.mkdir("moved"));
        QFile target(dir.filePath("moved/song.wav"));
        assert(target.open(QIODevice::WriteOnly));target.write("audio");target.close();
        const QString live=target.fileName();
        QStringList paths{dir.filePath("old/song.wav"),live,dir.filePath("old/other.wav")};
        auto matches=dm::matchMissing(paths,QDir(dir.filePath("moved")));
        assert(matches.size()==1 && matches.first().row==0 && matches.first().path==live);
        paths.append(dir.filePath("another/song.wav"));
        assert(dm::matchMissing(paths,QDir(dir.filePath("moved"))).isEmpty());
        paths.removeLast();
        paths.append(paths.first());
        matches=dm::matchMissing(paths,QDir(dir.filePath("moved")));
        assert(matches.size()==2 && matches[1].row==3);
    }
    QVector<bool> progress(15,false);
    assert(dm::sessionPlan(progress,3,0).exercise==0);
    for(int i=0;i<4;++i)progress[i]=true;
    assert(dm::sessionPlan(progress,3,0).exercise==4);
    assert(dm::sessionPlan(progress,0,3).exercise==7);
    assert(dm::sessionPlan(progress,2,1).exercise==4);
    progress.fill(true);
    assert(dm::sessionPlan(progress,0,0).exercise==6);
    dm::SbCheck usb;
    const QString sb="Pioneer DDJ-SB";
    assert(!usb.intercept(sb,182,31,127));
    usb.enable(true);
    assert(!usb.intercept("DDJ-SB2",182,31,127));
    assert(usb.intercept(sb,182,31,127));
    usb.intercept(sb,182,31,64);
    assert(usb.read().step==0);
    usb.intercept(sb,182,31,0);
    usb.intercept(sb,182,31,64);
    assert(usb.read().step==1);
    for(int d=0;d<2;++d){
        for(int key:{0,23+d,15,19}){
            for(int v:{0,127,key==19?0:64})usb.intercept(sb,key==23+d?182:176+d,key,v);
        }
        usb.intercept(sb,144+d,11,0);
        assert(usb.read().step==5+6*d);
        usb.intercept(sb,144+d,11,127);
        usb.intercept(sb,144+d,84,127);
    }
    assert(usb.read().step==13);
    usb.checkConnection({});
    assert(!usb.read().step);
    usb.enable(false);
    assert(!usb.intercept(sb,144,11,127));
    assert(dm::remaining(120,.5,1,false,true).text=="1:00");
    assert(dm::remaining(120,.75,1.5,false,true).ending);
    assert(!dm::remaining(120,.75,1.5,false,false).ending);
    assert(!dm::remaining(120,.75,1.49,false,true).ending);
    assert(dm::remaining(120,.99,1,true,true).text=="Loop");
    assert(!dm::remaining(120,.99,1,true,true).ending);
    assert(dm::remaining(0,0,1,false,true).text=="--:--");
    assert(dm::remaining(120,1.01,1,false,true).text=="0:00");
    assert(dm::remaining(120,.5,0,false,true).text=="--:--");
    assert(dm::harmony(1,22).startsWith("Relative"));
    assert(dm::harmony(22,1).startsWith("Relative"));
    assert(dm::harmony(22,15).startsWith("Neighbouring"));
    assert(dm::harmony(17,17).startsWith("Same"));
    assert(dm::harmony(1,7).startsWith("Different"));
    assert(dm::harmony(0,0).isEmpty());
    assert(dm::transition(120,118).contains("+1.7%"));
    assert(dm::transition(118,120).contains("-1.7%"));
    assert(dm::transition(85,170).startsWith("Half"));
    assert(dm::transition(170,85).startsWith("Half"));
    assert(dm::transition(85,120).startsWith("Wide"));
    assert(dm::transition(0,120).startsWith("Load"));
    assert(dm::transitionCost(120,119,1,6,3,3)<dm::transitionCost(120,120,1,2,3,3));
    assert(dm::transitionCost(120,119,1,6,4,3)>dm::transitionCost(120,118,1,6,4,4));
    assert(dm::transitionCost(120,60,0,0,3,3)<dm::transitionCost(120,90,0,0,3,3));
    {
        dm::PhraseMap map;
        for(int i=0;i<40;++i)map.beats.push_back(i*.5);
        assert(!map.checkPoint());
        map.marked=true;
        assert(map.checkPoint().value()==16.);
        map.origin=8;
        assert(!map.checkPoint());
        map.origin=7;
        assert(map.checkPoint().value()==19.5);
        assert(!map.checkPoint(0));
    }
    dm::Frame blend;
    blend.a.practice=0;
    blend.b.practice=1;
    blend.a.inMix=blend.b.inMix=true;
    blend.a.play=blend.b.play=true;
    blend.a.bpm=blend.b.bpm=120;
    dm::TimingTracker timing;
    auto run=[&](int start,int end){
        for(int t=start;t<=end;t+=100)assert(!timing.sample(blend,t));
    };
    run(0,1900);
    assert(!timing.finish());
    run(0,1000);
    blend.b.bpm=118;
    run(1100,2000);
    auto score=timing.finish();
    assert(score && score->longest==1000 && score->issueAt==1000 && score->issue==4 && score->pattern()==4);
    assert(score && score->score()==50 && score->drill()==4);
    blend.b.bpm=120;
    blend.b.phase=.25;
    run(0,2200);
    blend.fade=1;
    score=timing.sample(blend,2300);
    assert(score && score->longest==2200 && score->issueAt==0 && score->pattern()==7);
    assert(score && score->drill()==7 && score->score()==0);
    blend.fade=0;
    blend.b.phase=0;
    run(0,2000);
    score=timing.finish();
    assert(score && !score->longest && !score->pattern());
    assert(score && score->score()==100 && score->drill()==6);
    blend.a.sync=true;
    run(0,2000);
    score=timing.sample(blend,3000);
    assert(score && score->sync && score->drill()==4);
    timing.finish();
    blend.b.bpm=60;
    run(0,3000);
    assert(!timing.finish());
    blend.b.bpm=120;
    blend.b.inMix=false;
    run(0,3000);
    assert(!timing.finish());
    blend.b.inMix=true;
    blend.b.practice=-1;
    run(0,3000);
    assert(!timing.finish());
    dm::PhraseMap map{{0,.5,1,1.4,1.8},2,true};
    assert(map.nearest(.82)==2 && map.nearest(2)==4);
    assert(map.count(.5)==-1 && map.count(1)==0);
    assert(std::abs(map.count(1.6)-1.5)<.001);
    assert(dm::phraseText(32).startsWith("P2"));
    assert(dm::phraseText(31.8).endsWith("Beat 4"));
    {
        dm::Frame f;
        dm::Judge j;
        f.a.path=f.b.path="song";
        f.a.marked=f.b.marked=f.a.grid=f.b.grid=true;
        assert(!j.pass("ownGrid",f,{},.1));
        f.b.path="other";
        assert(j.pass("ownGrid",f,{},.1));
        f.fade=-1;
        assert(j.pass("ownCue",f,{},.1));
        f.a.play=true;
        f.a.bpm=f.b.bpm=120;
        assert(j.pass("ownTempo",f,{},.1));
        f.b.play=true;
        f.a.beats=30;
        assert(!j.pass("ownLaunch",f,{},.1) && j.missed);
        f.a.beats=32;
        assert(!j.pass("ownLaunch",f,f,.1));
        assert(j.pass("ownLaunch",f,{},.1));
        f.fade=0;
        for(int i=0;i<15;++i)assert(!j.pass("ownHold",f,f,.25));
        f.b.beats=.2;
        assert(!j.pass("ownHold",f,f,.25) && !j.held);
        f.b.beats=.01;
        for(int i=0;i<16;++i)j.pass("ownHold",f,f,.25);
        assert(j.held==4);
        f.fade=1;
        assert(j.pass("ownFinish",f,f,.1));
        f.b.sync=true;
        assert(!j.pass("ownFinish",f,f,.1));
    }
    {
        dm::Frame f;
        f.a.path="first"; f.b.path="second";
        f.a.grid=f.b.grid=f.a.marked=f.b.marked=true;
        f.a.inMix=f.b.inMix=f.a.play=f.b.play=true;
        f.a.bpm=f.b.bpm=120;
        dm::TimingTracker personal;
        for(int t=0;t<=2000;t+=100)assert(!personal.sample(f,t));
        auto result=personal.finish();
        assert(result && result->personal && result->score()==100);
        f.b.beats=.25;
        for(int t=0;t<=2000;t+=100)personal.sample(f,t);
        result=personal.finish();
        assert(result && result->score()==0 && result->issue==7);
        f.b.marked=false;
        for(int t=0;t<=2000;t+=100)personal.sample(f,t);
        assert(!personal.finish());
        f.b.marked=true; f.a.loop=true;
        for(int t=0;t<=2000;t+=100)personal.sample(f,t);
        assert(!personal.finish());
        f.a.loop=false;
        for(int t=0;t<=2000;t+=100)personal.sample(f,t);
        f.b.path="third";
        result=personal.sample(f,2100);
        assert(result && result->personal);
    }
    {
        dm::Judge j;
        dm::Frame f;
        f.a.practice=3; f.b.practice=5;
        f.a.rate=f.b.rate=1; f.fade=-1;
        assert(j.pass("openHalfPair",f,{},.06));
        f.a.play=true;
        assert(j.pass("openHalfStart",f,{},.06));
        f.b.play=true;
        f.a.position=30./128;
        assert(!j.pass("openHalfLaunch",f,{},.06) && j.missed);
        f.a.position=32./128;
        assert(j.pass("openHalfLaunch",f,{},.06));
        f.fade=0;
        assert(j.pass("openHalfBlend",f,{},.06));
        f.fade=1;
        assert(j.pass("openHalfFinish",f,{},.06));
        f.a.sync=true;
        assert(!j.pass("openHalfFinish",f,{},.06));
        f.a.sync=false; f.a.practice=2; f.b.practice=4;
        f.fade=-1; f.a.position=32./128;
        j={};
        assert(!j.pass("openCutCut",f,{},.06));
        auto previous=f;
        f.fade=1;
        assert(j.pass("openCutCut",f,previous,.06));
        j={}; f.fade=-1;
        assert(!j.pass("openCutCut",f,{},.06));
        for(int i=0;i<8;++i)j.pass("openCutCut",f,f,.06);
        f.fade=1;
        assert(!j.pass("openCutCut",f,f,.06) && j.missed);
    }
    dm::Judge judge;
    dm::Frame f, prev;
    auto pass=[&](QString rule){return judge.pass(rule,f,prev,.1);};
    assert(!pass("check"));
    assert(!pass("playA"));
    f.fade=-1;
    assert(pass("left"));
    f.a.play=true;
    assert(pass("playA"));
    f.b.bass=.05;
    assert(pass("lowB"));
    f.b.sync=true;
    assert(pass("syncB"));
    f.b.play=true;
    assert(pass("playB"));
    f.fade=.05;
    assert(pass("middle"));
    f.a.bass=0;
    assert(pass("lowA"));
    f.b.bass=1;
    assert(pass("bassB"));
    f.fade=1;
    assert(pass("right"));
    assert(!pass("phrase"));
    f.a.practice=0;
    f.a.position=.25;
    assert(pass("phrase"));
    prev=f;
    assert(!pass("phrase"));
    prev.b.play=false;
    f.a.position=.27;
    assert(!pass("phrase") && judge.missed);
    f.a.bpm=f.b.bpm=120;
    f.b.sync=false;
    assert(pass("tempo"));
    for(int i=0;i<50;i++)assert(!pass("align"));
    f.b.practice=1;
    f.a.phase=.99;
    f.b.phase=.02;
    for(int i=0;i<30;i++)assert(!pass("align"));
    f.b.phase=.2;
    assert(!pass("align") && judge.held==0);
    f.b.phase=.01;
    for(int i=0;i<41;i++)pass("align");
    assert(pass("align"));
    judge={};
    f.fade=0;
    f.audible=true;
    f.peak=true;
    for(int i=0;i<100;i++)assert(!pass("clean"));
    f.peak=false;
    for(int i=0;i<81;i++)pass("clean");
    assert(pass("clean"));
    std::cout<<"Native coach checks passed\n";
}
