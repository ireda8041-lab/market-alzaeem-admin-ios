import 'package:flutter/material.dart';

class LicensesScreen extends StatelessWidget {
  const LicensesScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('التراخيص'), centerTitle: true),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          _licenseTile(
            'رخصة تجارية',
            'ماركت الزعيم مرخص من وزارة التجارة والصناعة لمزاولة نشاط التجارة الإلكترونية والتوزيع.',
            Icons.business,
          ),
          _licenseTile(
            'شهادة ضريبة القيمة المضافة',
            'مسجل ضريبياً برقم:  XXX-XXX-XXX',
            Icons.receipt_long,
          ),
          _licenseTile(
            'السجل التجاري',
            'رقم السجل التجاري: XXXXXX\nتاريخ التأسيس: 2024',
            Icons.description,
          ),
          _licenseTile(
            'العلامة التجارية',
            'ماركت الزعيم علامة تجارية مسجلة ومحمية بموجب قوانين الملكية الفكرية.',
            Icons.copyright,
          ),
          _licenseTile(
            'شهادة الأمن السيبراني',
            'نطبق أعلى معايير أمن المعلومات لحماية بيانات عملائنا.',
            Icons.security,
          ),
        ],
      ),
    );
  }

  Widget _licenseTile(String title, String subtitle, IconData icon) {
    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      child: ListTile(
        leading: CircleAvatar(
          backgroundColor: const Color(0xFF059669).withValues(alpha: 0.1),
          child: Icon(icon, color: const Color(0xFF059669)),
        ),
        title: Text(title, style: const TextStyle(fontWeight: FontWeight.bold)),
        subtitle: Text(subtitle, style: const TextStyle(height: 1.4)),
      ),
    );
  }
}
