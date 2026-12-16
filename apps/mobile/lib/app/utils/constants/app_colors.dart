import 'package:flutter/material.dart';

/// The StandUp palette, shared with the CMS ("instrument panel on paper").
class AppColors {
  AppColors._();

  static const Color spruce = Color(0xFF121A17); // dark pine headers (the CMS sidebar)
  static const Color spruceActive = Color(0xFF1F2A26); // rings and tracks on the dark header
  static const Color spruceMuted = Color(0xFF84918B); // secondary text on the dark header
  static const Color primary = Color(0xFF1D5C4C); // pine
  static const Color sunrise = Color(0xFFF4A53A); // only for "now / live" moments
  static const Color sunriseSoft = Color(0xFFFCEFD9);
  static const Color paper = Color(0xFFF4F3EE);
  static const Color card = Colors.white;
  static const Color ink = Color(0xFF191C1A);
  static const Color muted = Color(0xFF5C5F58);
  static const Color border = Color(0xFFDEDBD2);
  static const Color inputBorder = Color(0xFFCFCCC1);

  // task status (fills and icons)
  static const Color todo = Color(0xFF8C8F87);
  static const Color inProgress = Color(0xFF3B6BD6);
  static const Color blocked = Color(0xFFD6453D);
  static const Color done = Color(0xFF2E9465);

  // darker versions of the status colours for text (4.5:1 on white)
  static const Color todoInk = Color(0xFF4E524B);
  static const Color inProgressInk = Color(0xFF2F58B5);
  static const Color blockedInk = Color(0xFFB2342D);
  static const Color doneInk = Color(0xFF1E6E4A);
}
