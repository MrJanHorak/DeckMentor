#pragma once
#include <QFileInfo>
#include <QString>
#include <QStringList>
#include <QDir>
#include <QHash>
#include <QSet>
#include <QVector>

namespace dm {
struct FileMatch {int row;QString path;};
// Match only missing files in the selected folder, and skip ambiguous names.
inline QVector<FileMatch> matchMissing(const QStringList& originals,const QDir& directory) {
    auto key=[](const QString& name){
#ifdef Q_OS_WIN
        return name.toCaseFolded();
#else
        return name;
#endif
    };
    QHash<QString,QSet<QString>> missing;
    for(const auto& path:originals)
        if(!path.isEmpty() && !QFileInfo(path).isFile())
            missing[key(QFileInfo(path).fileName())].insert(path);
    QHash<QString,QStringList> candidates;
    for(const auto& file:directory.entryInfoList(QDir::Files|QDir::NoDotAndDotDot))
        candidates[key(file.fileName())].append(file.absoluteFilePath());
    QVector<FileMatch> result;
    for(int i=0;i<originals.size();++i){
        const auto& path=originals[i];
        if(path.isEmpty() || QFileInfo(path).isFile())continue;
        const auto name=key(QFileInfo(path).fileName());
        if(missing.value(name).size()==1 && candidates.value(name).size()==1)
            result.append({i,candidates.value(name).first()});
    }
    return result;
}

// The setter changes only the set entry. Persist either the whole set or
// restore the original path when the transaction fails.
template<typename SetPath,typename Save>
bool relinkFile(QString original,const QString& replacement,SetPath setPath,Save save) {
    if(replacement.isEmpty() || !QFileInfo(replacement).isFile())return false;
    setPath(replacement);
    if(save())return true;
    setPath(original);
    return false;
}
}
