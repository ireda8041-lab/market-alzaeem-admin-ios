import 'package:hive/hive.dart';

class PendingSync extends HiveObject {
  String id;
  String endpoint;
  String method;
  Map<String, dynamic> payload;
  DateTime createdAt;
  int retryCount;

  PendingSync({
    required this.id,
    required this.endpoint,
    required this.method,
    required this.payload,
    required this.createdAt,
    this.retryCount = 0,
  });
}

class PendingSyncAdapter extends TypeAdapter<PendingSync> {
  @override
  final int typeId = 12;

  @override
  PendingSync read(BinaryReader reader) {
    return PendingSync(
      id: reader.readString(),
      endpoint: reader.readString(),
      method: reader.readString(),
      payload: reader.readMap().cast<String, dynamic>(),
      createdAt: DateTime.fromMillisecondsSinceEpoch(reader.readInt()),
      retryCount: reader.readInt(),
    );
  }

  @override
  void write(BinaryWriter writer, PendingSync obj) {
    writer.writeString(obj.id);
    writer.writeString(obj.endpoint);
    writer.writeString(obj.method);
    writer.writeMap(obj.payload);
    writer.writeInt(obj.createdAt.millisecondsSinceEpoch);
    writer.writeInt(obj.retryCount);
  }
}
